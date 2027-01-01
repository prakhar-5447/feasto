import { pool } from "../../database/pool.js";
import type {
    CreatePaymentIntentInput,
    PaymentIntent
} from "./payment.types.js";

export async function createPaymentIntent(
    input: CreatePaymentIntentInput,
    tokenHash: string,
    expiresAt: Date
): Promise<PaymentIntent> {
    const query = `
    INSERT INTO payment_intents (
      merchant_order_id,
      amount,
      currency,
      token_hash,
      expires_at
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;

    const result = await pool.query<PaymentIntent>(query, [
        input.merchantOrderId,
        input.amount,
        input.currency,
        tokenHash,
        expiresAt
    ]);

    return result.rows[0]!;
}

export async function findPaymentById(
    id: string
): Promise<PaymentIntent | null> {
    const result = await pool.query<PaymentIntent>(
        `SELECT * FROM payment_intents WHERE id = $1`,
        [id]
    );

    return result.rows[0] ?? null;
}

export async function findPaymentByTokenHash(
    tokenHash: string
): Promise<PaymentIntent | null> {
    const result = await pool.query<PaymentIntent>(
        `
      SELECT *
      FROM payment_intents
      WHERE token_hash = $1
      LIMIT 1
    `,
        [tokenHash]
    );

    return result.rows[0] ?? null;
}

export async function expirePaymentIntent(
    tokenHash: string
): Promise<void> {
    await pool.query(
        `
      UPDATE payment_intents
      SET
        status = 'EXPIRED',
        updated_at = NOW()
      WHERE
        token_hash = $1
        AND status = 'PENDING'
        AND expires_at <= NOW()
    `,
        [tokenHash]
    );
}

export async function transitionPaymentIntent(
    paymentId: string,
    nextStatus: "SUCCESS" | "FAILED"
): Promise<PaymentIntent | null> {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const result = await client.query<PaymentIntent>(
            `
        UPDATE payment_intents
        SET
          status = $2,
          processed_at = NOW(),
          updated_at = NOW()
        WHERE
          id = $1
          AND status = 'PENDING'
          AND expires_at > NOW()
        RETURNING *
      `,
            [paymentId, nextStatus]
        );

        const payment = result.rows[0];

        // No payment was transitioned.
        if (!payment) {
            await client.query("COMMIT");
            return null;
        }

        const eventType =
            nextStatus === "SUCCESS"
                ? "payment.succeeded"
                : "payment.failed";

        const payload = {
            eventType,
            data: {
                paymentId: payment.id,
                merchantOrderId: payment.merchant_order_id,
                amountInPaise: payment.amount,
                currency: payment.currency,
                status: payment.status,
                processedAt: payment.processed_at
            }
        };

        await client.query(
            `
        INSERT INTO payment_webhook_events (
          payment_intent_id,
          event_type,
          payload
        )
        VALUES ($1, $2, $3::jsonb)
      `,
            [
                payment.id,
                eventType,
                JSON.stringify(payload)
            ]
        );

        await client.query("COMMIT");

        return payment;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function expirePaymentIntentById(
    paymentId: string
): Promise<void> {
    await pool.query(
        `
      UPDATE payment_intents
      SET
        status = 'EXPIRED',
        updated_at = NOW()
      WHERE
        id = $1
        AND status = 'PENDING'
        AND expires_at <= NOW()
    `,
        [paymentId]
    );
}