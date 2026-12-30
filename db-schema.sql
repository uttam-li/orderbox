-- SQLite schema dump. Extracted 2026-12-21. Schema only, no row data.
-- Two reconciliation tables are excluded from this dump.

CREATE TABLE companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_normalized TEXT GENERATED ALWAYS AS (lower(trim(name))) STORED,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(name_normalized)
    );
CREATE TABLE sqlite_sequence(name,seq);
CREATE TABLE models (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      model_name TEXT NOT NULL,
      model_name_normalized TEXT GENERATED ALWAYS AS (lower(trim(model_name))) STORED,
      length_mm INTEGER NOT NULL,
      width_mm INTEGER NOT NULL,
      height_mm INTEGER NOT NULL,
      flap_mm INTEGER NOT NULL,
      top_paper REAL NOT NULL,
      flute_paper REAL NOT NULL,
      bottom_paper REAL NOT NULL,
      ply INTEGER NOT NULL CHECK (ply IN (3, 5, 7, 9)),
      ups REAL NOT NULL,
      paper_rate_paise TEXT NOT NULL,
      liner_rate_paise TEXT NOT NULL,
      conversion_rate REAL NOT NULL DEFAULT 0,
      printing REAL NOT NULL DEFAULT 0,
      lamination REAL NOT NULL DEFAULT 0,
      calculation_mode TEXT NOT NULL DEFAULT 'auto',
      manual_decal_inch REAL,
      manual_cutting_inch REAL,
      box_rate_paise TEXT NOT NULL,
      times_used INTEGER NOT NULL DEFAULT 0,
      last_used_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')), notes TEXT, paper_notes TEXT, flute_type TEXT NOT NULL DEFAULT 'N' CHECK (flute_type IN ('E', 'N')),
      FOREIGN KEY(company_id) REFERENCES companies(id) ON DELETE CASCADE,
      UNIQUE(company_id, model_name_normalized)
    );
CREATE TABLE purchase_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      po_number INTEGER NOT NULL CHECK (po_number > 0),
      po_date TEXT NOT NULL,
      company_id INTEGER NOT NULL,
      model_id INTEGER NOT NULL,
      box_order INTEGER NOT NULL,
      snapshot_json TEXT NOT NULL,
      pdf_path TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(company_id) REFERENCES companies(id) ON DELETE RESTRICT,
      FOREIGN KEY(model_id) REFERENCES models(id) ON DELETE RESTRICT,
      UNIQUE(po_number)
    );
CREATE TABLE settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
CREATE INDEX idx_models_company_id ON models(company_id);
CREATE INDEX idx_purchase_orders_company_id ON purchase_orders(company_id);
CREATE INDEX idx_purchase_orders_model_id ON purchase_orders(model_id);
CREATE INDEX idx_purchase_orders_po_date ON purchase_orders(po_date);
CREATE TABLE challans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challan_number INTEGER NOT NULL CHECK (challan_number > 0),
      challan_date TEXT NOT NULL,
      company_id INTEGER NOT NULL,
      notes TEXT,
      snapshot_json TEXT NOT NULL DEFAULT '{}',
      pdf_path TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(company_id) REFERENCES companies(id) ON DELETE RESTRICT,
      UNIQUE(challan_number)
    );
CREATE INDEX idx_challans_company_id ON challans(company_id);
CREATE INDEX idx_challans_challan_date ON challans(challan_date);
CREATE TABLE credits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      credit_date TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount > 0),
      mode TEXT NOT NULL CHECK (mode IN ('bank', 'cash')),
      notes TEXT,
      reference_number TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(company_id) REFERENCES companies(id) ON DELETE CASCADE
    );
CREATE INDEX idx_credits_company_id ON credits(company_id);
CREATE INDEX idx_credits_credit_date ON credits(credit_date);
CREATE TABLE company_opening_balances (
  company_id INTEGER PRIMARY KEY,
  amount_paise TEXT NOT NULL CHECK (length(amount_paise) > 0 AND amount_paise NOT GLOB '*[^0-9]*'),
  direction TEXT NOT NULL CHECK (direction IN ('owed', 'advance')),
  opening_date TEXT,
  FOREIGN KEY(company_id) REFERENCES companies(id) ON DELETE CASCADE
);
CREATE INDEX idx_companies_name ON companies(name);
CREATE INDEX idx_models_name ON models(model_name);
CREATE INDEX idx_credits_amount ON credits(amount);
CREATE INDEX idx_challans_company_date ON challans(company_id, challan_date);
CREATE INDEX idx_purchase_orders_company_model_date ON purchase_orders(company_id, model_id, po_date);
CREATE INDEX idx_credits_company_date ON credits(company_id, credit_date);
CREATE INDEX idx_purchase_orders_created_at ON purchase_orders(created_at);
CREATE INDEX idx_challans_created_at ON challans(created_at);
CREATE INDEX idx_credits_created_at ON credits(created_at);
CREATE TABLE stock_document_order (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('po', 'challan')),
  document_id INTEGER NOT NULL,
  UNIQUE(kind, document_id)
);
CREATE TRIGGER stock_po_insert AFTER INSERT ON purchase_orders BEGIN
    INSERT INTO stock_document_order(kind, document_id) VALUES ('po', NEW.id);
  END;
CREATE TRIGGER stock_challan_insert AFTER INSERT ON challans BEGIN
    INSERT INTO stock_document_order(kind, document_id) VALUES ('challan', NEW.id);
  END;
CREATE TRIGGER stock_po_delete AFTER DELETE ON purchase_orders BEGIN
    DELETE FROM stock_document_order WHERE kind = 'po' AND document_id = OLD.id;
  END;
CREATE TRIGGER stock_challan_delete AFTER DELETE ON challans BEGIN
    DELETE FROM stock_document_order WHERE kind = 'challan' AND document_id = OLD.id;
  END;
