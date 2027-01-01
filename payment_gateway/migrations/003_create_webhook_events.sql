CREATE TABLE
    payment_webhook_events (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid (),
        payment_intent_id UUID NOT NULL REFERENCES payment_intents (id),
        event_type VARCHAR(100) NOT NULL,
        payload JSONB NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'DELIVERED')),
        attempts INTEGER NOT NULL DEFAULT 0,
        next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW (),
        last_error TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW (),
        delivered_at TIMESTAMPTZ
    );

CREATE INDEX idx_webhook_events_pending ON payment_webhook_events (status, next_attempt_at, created_at);