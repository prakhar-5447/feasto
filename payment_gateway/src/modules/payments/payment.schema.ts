import { z } from "zod";

export const createPaymentSchema = z.object({
    merchantOrderId: z.string().trim().min(1).max(100),

    amount: z.number()
        .int()
        .positive()
        .max(100_000_000),

    currency: z.literal("INR")
});
