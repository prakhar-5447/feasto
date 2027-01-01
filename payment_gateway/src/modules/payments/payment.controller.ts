import type {
    Request,
    Response,
    NextFunction
} from "express";

import { createPaymentSchema } from "./payment.schema.js";
import { createPayment } from "./payment.service.js";

export async function createPaymentController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const validation = createPaymentSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment request",
                errors: validation.error.flatten()
            });
        }

        const payment = await createPayment(validation.data);

        return res.status(201).json({
            success: true,
            message: "Payment intent created successfully",
            data: payment
        });
    } catch (error) {
        next(error);
    }
}