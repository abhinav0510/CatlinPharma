ALTER TABLE users MODIFY role ENUM('ROLE_SUPER_ADMIN','ROLE_ADMIN','ROLE_BILLING','ROLE_EDITOR') NOT NULL;

CREATE TABLE activity_log (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  created_at DATETIME(6) NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  method VARCHAR(10) NOT NULL,
  path VARCHAR(500) NOT NULL,
  ip VARCHAR(64) DEFAULT NULL,
  KEY idx_activity_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Trade details of a product. Edited from Stock, never sent to the public website.
ALTER TABLE products
  ADD COLUMN hsn_code VARCHAR(8) DEFAULT NULL,
  ADD COLUMN gst_rate DECIMAL(5,2) DEFAULT NULL,
  ADD COLUMN manufacturer VARCHAR(255) DEFAULT NULL,
  ADD COLUMN barcode VARCHAR(64) DEFAULT NULL,
  ADD COLUMN reorder_level INT NOT NULL DEFAULT 0;

CREATE TABLE stock_batches (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT NOT NULL,
  batch_number VARCHAR(50) NOT NULL,
  expiry_date DATE NOT NULL,
  quantity INT NOT NULL,
  mrp DECIMAL(12,2) NOT NULL,
  purchase_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  trade_price DECIMAL(12,2) DEFAULT NULL,
  UNIQUE KEY uk_batch (product_id, batch_number),
  KEY idx_batch_expiry (expiry_date),
  CONSTRAINT chk_batch_quantity CHECK (quantity >= 0),
  CONSTRAINT fk_batch_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Every change of stock, so the quantity of a batch can always be explained.
CREATE TABLE stock_movements (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  batch_id BIGINT NOT NULL,
  change_qty INT NOT NULL,
  balance INT NOT NULL,
  reason VARCHAR(30) NOT NULL,
  supplier VARCHAR(255) DEFAULT NULL,
  reference VARCHAR(100) DEFAULT NULL,
  note VARCHAR(500) DEFAULT NULL,
  created_by VARCHAR(255) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  KEY idx_movement_created (created_at),
  CONSTRAINT fk_movement_batch FOREIGN KEY (batch_id) REFERENCES stock_batches (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customers (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(20) NOT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  email VARCHAR(255) DEFAULT NULL,
  address VARCHAR(500) DEFAULT NULL,
  state_code CHAR(2) DEFAULT NULL,
  gstin CHAR(15) DEFAULT NULL,
  drug_license VARCHAR(100) DEFAULT NULL,
  credit_limit DECIMAL(12,2) NOT NULL DEFAULT 0,
  is_active BIT(1) NOT NULL DEFAULT b'1',
  created_at DATETIME(6) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Consecutive document numbers per financial year
CREATE TABLE document_counters (
  series VARCHAR(20) NOT NULL PRIMARY KEY,
  last_number INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Seller and buyer are copied into the invoice: a later change of address must not alter an issued bill.
CREATE TABLE invoices (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(16) NOT NULL UNIQUE,
  created_at DATETIME(6) NOT NULL,
  created_by VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ISSUED',
  title VARCHAR(30) NOT NULL,
  seller_name VARCHAR(255) NOT NULL,
  seller_address VARCHAR(1000) DEFAULT NULL,
  seller_phone VARCHAR(50) DEFAULT NULL,
  seller_gstin CHAR(15) DEFAULT NULL,
  seller_drug_license VARCHAR(255) DEFAULT NULL,
  customer_id BIGINT DEFAULT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(30) DEFAULT NULL,
  customer_address VARCHAR(500) DEFAULT NULL,
  customer_gstin CHAR(15) DEFAULT NULL,
  customer_drug_license VARCHAR(100) DEFAULT NULL,
  place_of_supply CHAR(2) DEFAULT NULL,
  patient_name VARCHAR(255) DEFAULT NULL,
  prescriber VARCHAR(500) DEFAULT NULL,
  prices_include_tax BIT(1) NOT NULL,
  taxable DECIMAL(14,2) NOT NULL,
  cgst DECIMAL(14,2) NOT NULL,
  sgst DECIMAL(14,2) NOT NULL,
  igst DECIMAL(14,2) NOT NULL,
  round_off DECIMAL(4,2) NOT NULL,
  total DECIMAL(14,2) NOT NULL,
  paid DECIMAL(14,2) NOT NULL DEFAULT 0,
  returned DECIMAL(14,2) NOT NULL DEFAULT 0,
  notes VARCHAR(500) DEFAULT NULL,
  cancel_reason VARCHAR(500) DEFAULT NULL,
  KEY idx_invoice_created (created_at),
  CONSTRAINT fk_invoice_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE invoice_items (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  invoice_id BIGINT NOT NULL,
  batch_id BIGINT NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  prescription_type VARCHAR(30) DEFAULT NULL,
  hsn_code VARCHAR(8) DEFAULT NULL,
  batch_number VARCHAR(50) NOT NULL,
  expiry_date DATE NOT NULL,
  quantity INT NOT NULL,
  returned_quantity INT NOT NULL DEFAULT 0,
  mrp DECIMAL(12,2) NOT NULL,
  rate DECIMAL(12,2) NOT NULL,
  purchase_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount_percent DECIMAL(5,2) NOT NULL,
  gst_rate DECIMAL(5,2) NOT NULL,
  taxable DECIMAL(14,2) NOT NULL,
  cgst DECIMAL(14,2) NOT NULL,
  sgst DECIMAL(14,2) NOT NULL,
  igst DECIMAL(14,2) NOT NULL,
  CONSTRAINT fk_item_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id),
  CONSTRAINT fk_item_batch FOREIGN KEY (batch_id) REFERENCES stock_batches (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE credit_notes (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(16) NOT NULL UNIQUE,
  invoice_id BIGINT NOT NULL,
  created_at DATETIME(6) NOT NULL,
  created_by VARCHAR(255) NOT NULL,
  reason VARCHAR(500) NOT NULL,
  restocked BIT(1) NOT NULL,
  taxable DECIMAL(14,2) NOT NULL,
  cgst DECIMAL(14,2) NOT NULL,
  sgst DECIMAL(14,2) NOT NULL,
  igst DECIMAL(14,2) NOT NULL,
  round_off DECIMAL(4,2) NOT NULL,
  total DECIMAL(14,2) NOT NULL,
  KEY idx_credit_created (created_at),
  CONSTRAINT fk_credit_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE credit_note_items (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  credit_note_id BIGINT NOT NULL,
  invoice_item_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  taxable DECIMAL(14,2) NOT NULL,
  cgst DECIMAL(14,2) NOT NULL,
  sgst DECIMAL(14,2) NOT NULL,
  igst DECIMAL(14,2) NOT NULL,
  CONSTRAINT fk_cnitem_note FOREIGN KEY (credit_note_id) REFERENCES credit_notes (id),
  CONSTRAINT fk_cnitem_item FOREIGN KEY (invoice_item_id) REFERENCES invoice_items (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Money received (positive) and refunded (negative)
CREATE TABLE payments (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  invoice_id BIGINT NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  mode VARCHAR(20) NOT NULL,
  reference VARCHAR(100) DEFAULT NULL,
  created_by VARCHAR(255) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  KEY idx_payment_created (created_at),
  CONSTRAINT fk_payment_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Texts about own production are now only shown for a manufacturer. Existing sites keep what they showed.
INSERT INTO settings (setting_key, setting_value)
  SELECT 'business_type', 'MANUFACTURER' FROM settings WHERE setting_key = 'site_name' AND setting_value <> '';
