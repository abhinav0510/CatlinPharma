ALTER TABLE users MODIFY role ENUM('ROLE_SUPER_ADMIN','ROLE_ADMIN','ROLE_QUALITY','ROLE_PRODUCTION','ROLE_BILLING','ROLE_EDITOR') NOT NULL;

-- trade_price is the price to retailers (PTR); stockist_price the price to stockists and distributors (PTS).
-- A batch with a blocked_reason cannot be sold (recall).
ALTER TABLE stock_batches
  ADD COLUMN stockist_price DECIMAL(12,2) DEFAULT NULL,
  ADD COLUMN blocked_reason VARCHAR(500) DEFAULT NULL;

CREATE TABLE materials (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  type VARCHAR(20) NOT NULL,
  unit VARCHAR(10) NOT NULL,
  reorder_level DECIMAL(14,3) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE material_lots (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  material_id BIGINT NOT NULL,
  lot_number VARCHAR(50) NOT NULL,
  supplier VARCHAR(255) NOT NULL,
  supplier_invoice VARCHAR(100) DEFAULT NULL,
  expiry_date DATE DEFAULT NULL,
  received_quantity DECIMAL(14,3) NOT NULL,
  quantity DECIMAL(14,3) NOT NULL,
  unit_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'QUARANTINE',
  received_by VARCHAR(255) NOT NULL,
  received_at DATETIME(6) NOT NULL,
  test_reference VARCHAR(100) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  UNIQUE KEY uk_lot (material_id, supplier, lot_number),
  CONSTRAINT chk_lot_quantity CHECK (quantity >= 0),
  CONSTRAINT fk_lot_material FOREIGN KEY (material_id) REFERENCES materials (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE production_batches (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT NOT NULL,
  batch_number VARCHAR(50) NOT NULL,
  mfg_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  planned_quantity INT NOT NULL,
  produced_quantity INT DEFAULT NULL,
  mrp DECIMAL(12,2) NOT NULL,
  trade_price DECIMAL(12,2) DEFAULT NULL,
  stockist_price DECIMAL(12,2) DEFAULT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'IN_PRODUCTION',
  started_by VARCHAR(255) NOT NULL,
  started_at DATETIME(6) NOT NULL,
  finished_by VARCHAR(255) DEFAULT NULL,
  finished_at DATETIME(6) DEFAULT NULL,
  production_note VARCHAR(500) DEFAULT NULL,
  test_reference VARCHAR(100) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  UNIQUE KEY uk_production (product_id, batch_number),
  CONSTRAINT fk_production_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Which lot went into which batch: the basis of every recall
CREATE TABLE production_materials (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  production_id BIGINT NOT NULL,
  lot_id BIGINT NOT NULL,
  quantity DECIMAL(14,3) NOT NULL,
  issued_by VARCHAR(255) NOT NULL,
  issued_at DATETIME(6) NOT NULL,
  CONSTRAINT fk_pm_production FOREIGN KEY (production_id) REFERENCES production_batches (id),
  CONSTRAINT fk_pm_lot FOREIGN KEY (lot_id) REFERENCES material_lots (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- The product is sold to manufacturers; other business types remain a setting
INSERT IGNORE INTO settings (setting_key, setting_value) VALUES ('business_type', 'MANUFACTURER');
