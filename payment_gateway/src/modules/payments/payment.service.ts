import {
    createHash,
    randomBytes
} from "node:crypto";

import QRCode from "qrcode";

import { env } from "../../config/env.js";

import {
    expirePaymentIntent,
    expirePaymentIntentById,
    findPaymentById,
    findPaymentByTokenHash,
    createPaymentIntent as insertPaymentIntent,
    transitionPaymentIntent
} from "./payment.repository.js";

import type {
    CreatePaymentIntentInput
} from "./payment.types.js";

export async function createPayment(
    input: CreatePaymentIntentInput
) {
    // Generate a high-entropy, unpredictable token.
    const token = randomBytes(32).toString("base64url");

    // Only store the token hash.
    const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

    const expiresAt = new Date(
        Date.now() + env.PAYMENT_EXPIRY_MINUTES * 60_000
    );

    const payment = await insertPaymentIntent(
        input,
        tokenHash,
        expiresAt
    );

    // QR points to the payment scan endpoint.
    const qrPayload = `${env.PAYMENT_QR_BASE_URL}/${token}`;

    const qrCode = await QRCode.toDataURL(qrPayload, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 300
    });

    return {
        paymentId: payment.id,
        merchantOrderId: payment.merchant_order_id,
        amount: Number(payment.amount),
        currency: payment.currency,
        status: payment.status,
        expiresAt: payment.expires_at,
        qrCode
    };
}

export async function scanPaymentIntent(token: string) {
    const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

    await expirePaymentIntent(tokenHash);

    const payment = await findPaymentByTokenHash(tokenHash);

    if (!payment) {
        return null;
    }

    return {
        paymentId: payment.id,
        merchantOrderId: payment.merchant_order_id,
        amountInPaise: payment.amount,
        displayAmount: (Number(payment.amount) / 100).toFixed(2),
        currency: payment.currency,
        status: payment.status,
        expiresAt: payment.expires_at
    };
}

export async function processPaymentIntent(
    paymentId: string,
    nextStatus: "SUCCESS" | "FAILED"
) {
    // Attempt the atomic state transition.
    const updatedPayment = await transitionPaymentIntent(
        paymentId,
        nextStatus
    );

    if (updatedPayment) {
        return {
            outcome: "processed" as const,
            payment: updatedPayment
        };
    }

    // The transition failed. Determine why.
    let payment = await findPaymentById(paymentId);

    if (!payment) {
        return {
            outcome: "not_found" as const
        };
    }

    // Expire it if it is still pending but its deadline has passed.
    if (payment.status === "PENDING") {
        await expirePaymentIntentById(paymentId);
        payment = await findPaymentById(paymentId);

        if (!payment) {
            return {
                outcome: "not_found" as const
            };
        }

        if (payment.status === "EXPIRED") {
            return {
                outcome: "expired" as const
            };
        }
    }

    return {
        outcome: "already_processed" as const,
        payment
    };
}