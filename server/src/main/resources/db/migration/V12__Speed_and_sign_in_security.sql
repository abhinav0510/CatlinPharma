-- Reports over a long period read these columns only, so the index answers them without opening every invoice
ALTER TABLE invoices ADD KEY idx_invoice_report (created_at, status, rep_id, territory_id, customer_id, taxable);

-- A password that an administrator chose must be replaced by the person before anything else works
ALTER TABLE users ADD COLUMN password_temporary BIT(1) NOT NULL DEFAULT b'0';

-- Written by scripts/backup.sh; the dashboard warns administrators when the last entry is old
CREATE TABLE backup_log (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  finished_at DATETIME NOT NULL,
  kilobytes BIGINT NOT NULL,
  offsite BIT(1) NOT NULL DEFAULT b'0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
