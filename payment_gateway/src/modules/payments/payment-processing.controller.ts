import type {
    Request,
    Response,
    NextFunction
} from "express";

import { processPaymentIntent } from "./payment.service.js";

function createProcessingController(
    nextStatus: "SUCCESS" | "FAILED"
) {
    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ) => {
        try {
            const paymentId = req.params.paymentId;

            if (
                typeof paymentId !== "string" ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(paymentId)
            ) {
                res.status(400).json({
                    success: false,
                    message: "Invalid payment ID"
                });
                return;
            }

            const result = await processPaymentIntent(
                paymentId,
                nextStatus
            );

            if (result.outcome === "not_found") {
                res.status(404).json({
                    success: false,
                    message: "Payment not found"
                });
                return;
            }

            if (result.outcome === "expired") {
                res.status(410).json({
                    success: false,
                    message: "Payment has expired"
                });
                return;
            }

            if (result.outcome === "already_processed") {
                res.status(409).json({
                    success: false,
                    message: "Payment has already been processed",
                    data: {
                        paymentId: result.payment.id,
                        status: result.payment.status
                    }
                });
                return;
            }

            res.status(200).json({
                success: true,
                message:
                    nextStatus === "SUCCESS"
                        ? "Payment approved successfully"
                        : "Payment rejected successfully",
                data: {
                    paymentId: result.payment.id,
                    merchantOrderId: result.payment.merchant_order_id,
                    amountInPaise: result.payment.amount,
                    currency: result.payment.currency,
                    status: result.payment.status,
                    processedAt: result.payment.processed_at
                }
            });
        } catch (error) {
            next(error);
        }
    };
}

export const approvePaymentController =
    createProcessingController("SUCCESS");

export const rejectPaymentController =
    createProcessingController("FAILED");