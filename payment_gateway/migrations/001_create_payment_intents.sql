CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE
    payment_intents (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
        merchant_order_id VARCHAR(100) NOT NULL,
        amount BIGINT NOT NULL CHECK (amount > 0),
        currency VARCHAR(3) NOT NULL DEFAULT 'INR',
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (
            status IN (
                'PENDING',
                'SUCCESS',
                'FAILED',
                'EXPIRED',
                'CANCELLED'
            )
        ),
        token_hash VARCHAR(64) NOT NULL UNIQUE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW (),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW ()
    );

CREATE INDEX idx_payment_intents_merchant_order ON payment_intents (merchant_order_id);

CREATE INDEX idx_payment_intents_status_expiry ON payment_intents (status, expires_at);

CREATE INDEX idx_payment_intents_created_at ON payment_intents (created_at DESC);