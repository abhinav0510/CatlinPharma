-- The Product entity has had brochure_url since V5, but no migration created it, so a fresh
-- database failed schema validation on start-up. Conditional because some databases already
-- received the column from Hibernate's ddl-auto=update.
SET @preparedStatement = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'brochure_url') > 0,
  'SELECT 1',
  'ALTER TABLE products ADD COLUMN brochure_url VARCHAR(500)'
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;
