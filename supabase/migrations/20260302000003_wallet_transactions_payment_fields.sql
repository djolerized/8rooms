-- =============================================================
-- Migracija: Proširenje wallet_transactions za plaćanja
-- Dodaje status, payment_method, reference za manuelna plaćanja
-- =============================================================

ALTER TABLE wallet_transactions
  ADD COLUMN IF NOT EXISTS status         varchar(20) DEFAULT 'completed'
    CONSTRAINT wallet_transactions_status_check
      CHECK (status IN ('pending', 'completed', 'failed')),
  ADD COLUMN IF NOT EXISTS payment_method varchar(30)
    CONSTRAINT wallet_transactions_method_check
      CHECK (payment_method IN ('ips_qr', 'uplatnica', 'kartica') OR payment_method IS NULL),
  ADD COLUMN IF NOT EXISTS reference      varchar(100);

-- Postojeće 'deposit' transakcije su automatski completed
UPDATE wallet_transactions
SET status = 'completed'
WHERE type = 'deposit' AND status IS NULL;

CREATE INDEX IF NOT EXISTS idx_wallet_transactions_status
  ON wallet_transactions(status)
  WHERE type = 'deposit';
