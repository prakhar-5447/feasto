import type {
    Request,
    Response,
    NextFunction
} from "express";

import { scanPaymentIntent } from "./payment.service.js";

export async function scanPaymentController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const token = req.params.token;

        if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
            res.status(404).json({
                success: false,
                message: "Invalid or unknown payment QR code"
            });
            return;
        }

        const payment = await scanPaymentIntent(token);

        if (!payment) {
            res.status(404).json({
                success: false,
                message: "Invalid or unknown payment QR code"
            });
            return;
        }

        if (payment.status === "EXPIRED") {
            res.status(410).json({
                success: false,
                message: "This payment QR code has expired"
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: payment
        });
    } catch (error) {
        next(error);
    }
}