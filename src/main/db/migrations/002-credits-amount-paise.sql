-- Store credit amounts as canonical paise text like every other money column,
-- and prevent a company with credits from being cascade-deleted.
--
-- Existing REAL rupee amounts are converted without going through the
-- application layer. A value that cannot become a positive, 18-digit paise
-- string fails the CHECK below, which rolls the whole migration back.

CREATE TABLE credits_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL,
  credit_date TEXT NOT NULL,
  amount_paise TEXT NOT NULL CHECK (
    length(amount_paise) BETWEEN 1 AND 18
    AND amount_paise NOT GLOB '*[^0-9]*'
    AND amount_paise NOT GLOB '0*'
  ),
  mode TEXT NOT NULL CHECK (mode IN ('bank', 'cash')),
  notes TEXT,
  reference_number TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE RESTRICT
);

INSERT INTO credits_new (
  id,
  company_id,
  credit_date,
  amount_paise,
  mode,
  notes,
  reference_number,
  created_at
)
SELECT
  id,
  company_id,
  credit_date,
  CAST(CAST(ROUND(amount * 100) AS INTEGER) AS TEXT),
  mode,
  notes,
  reference_number,
  created_at
FROM credits;

DROP TABLE credits;
ALTER TABLE credits_new RENAME TO credits;

CREATE INDEX idx_credits_company_id ON credits (company_id);
CREATE INDEX idx_credits_credit_date ON credits (credit_date);
CREATE INDEX idx_credits_company_date ON credits (company_id, credit_date);
CREATE INDEX idx_credits_created_at ON credits (created_at);
