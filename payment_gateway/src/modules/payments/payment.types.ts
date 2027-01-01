export type PaymentStatus =
    | "PENDING"
    | "SUCCESS"
    | "FAILED"
    | "EXPIRED"
    | "CANCELLED";

export interface CreatePaymentIntentInput {
    merchantOrderId: string;
    amount: number;
    currency: string;
}

export interface PaymentIntent {
    id: string;
    merchant_order_id: string;
    amount: string;
    currency: string;
    status: PaymentStatus;
    token_hash: string;
    expires_at: Date;
    created_at: Date;
    updated_at: Date;
    processed_at: Date | null;
}
