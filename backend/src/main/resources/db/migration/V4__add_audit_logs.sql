CREATE TABLE audit_logs (
    id UUID PRIMARY KEY,
    actor VARCHAR(80) NOT NULL,
    action VARCHAR(20) NOT NULL,
    resource_type VARCHAR(40) NOT NULL,
    resource_id UUID,
    summary VARCHAR(240) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_occurred_at ON audit_logs (occurred_at DESC);
