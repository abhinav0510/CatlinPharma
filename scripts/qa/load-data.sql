-- About two years of work of a company with 100 representatives, for speed tests.
-- WRITES TEST DATA: only into a scratch database whose tables the server has already created.
-- mysql -u root -p <scratch database> < scripts/qa/load-data.sql
-- Afterwards: node scripts/qa/load-check.mjs <server url> <super admin e-mail> <password>
SET SESSION cte_max_recursion_depth = 1000000;
SET FOREIGN_KEY_CHECKS = 0;
CREATE TABLE load_n (n INT PRIMARY KEY);
INSERT INTO load_n WITH RECURSIVE x AS (SELECT 0 AS n UNION ALL SELECT n + 1 FROM x WHERE n < 299999) SELECT n FROM x;

INSERT INTO org_units (id, parent_id, level, name) SELECT 1000 + n, IF(n < 5, NULL, 1000 + n % 5), IF(n < 5, 'Zone', 'Territory'), CONCAT('Load area ', n) FROM load_n WHERE n < 105;
-- The sign-in of every test person is the password of the super admin who was created first
SET @password = (SELECT password FROM users ORDER BY id LIMIT 1);
INSERT INTO users (id, created_at, email, name, password, role, is_active) SELECT 1000 + n, NOW(), CONCAT('load', n, '@qa.test'), CONCAT('Person ', n), @password, IF(n < 5, 'ROLE_MANAGER', 'ROLE_MR'), 1 FROM load_n WHERE n < 105;
INSERT INTO staff_profiles (user_id, manager_id, unit_id) SELECT 1000 + n, IF(n < 5, NULL, 1000 + n % 5), 1000 + n FROM load_n WHERE n < 105;
INSERT INTO categories (id, name, slug) VALUES (1000, 'Load', 'load');
INSERT INTO products (id, name, category_id, is_active, hsn_code, gst_rate, mrp, ptr, pts, pack_size, prescription_type) SELECT 1000 + n, CONCAT('Medicine ', n), 1000, 1, '30049099', 5, 100, 75, 68, '10 tablets', 'SCHEDULE_H' FROM load_n WHERE n < 500;
INSERT INTO stock_batches (id, product_id, batch_number, expiry_date, quantity, mrp, purchase_price, trade_price, warehouse_id) SELECT 1000 + n, 1000 + n % 500, CONCAT('L', n), CURDATE() + INTERVAL 30 + n % 700 DAY, 100000, 100, 30, 75, 1 FROM load_n WHERE n < 2000;
INSERT INTO customers (id, name, type, phone, city, state_code, credit_limit, is_active, created_at, status, territory_id, assigned_rep_id) SELECT 1000 + n, CONCAT('Customer ', n), IF(n % 20 = 0, 'STOCKIST', 'PHARMACY'), CONCAT('98', LPAD(n, 8, '0')), CONCAT('City ', n % 90), '07', 100000, 1, NOW() - INTERVAL n % 700 DAY, 'APPROVED', 1005 + n % 100, 1005 + n % 100 FROM load_n WHERE n < 5000;
INSERT INTO doctors (id, name, speciality, grade, phone, city, territory_id, assigned_rep_id, is_active, created_at) SELECT 1000 + n, CONCAT('Dr Load ', n), 'Physician', ELT(1 + n % 3, 'A', 'B', 'C'), CONCAT('97', LPAD(n, 8, '0')), CONCAT('City ', n % 90), 1005 + n % 100, 1005 + n % 100, 1, NOW() FROM load_n WHERE n < 20000;
INSERT INTO invoices (id, number, created_at, created_by, status, title, seller_name, customer_id, customer_name, customer_phone, prices_include_tax, taxable, cgst, sgst, igst, round_off, total, paid, returned, rep_id, territory_id)
  SELECT 1000 + n, CONCAT('LOAD-', n), NOW() - INTERVAL (99999 - n) * 10 MINUTE, 'load', 'ISSUED', 'Tax invoice', 'Load', 1000 + n % 5000, CONCAT('Customer ', n % 5000), CONCAT('98', LPAD(n % 5000, 8, '0')), 0, 2250, 56.25, 56.25, 0, 0.5, 2363, IF(n % 10 = 0, 0, 2363), 0, 1005 + n % 100, 1005 + n % 100 FROM load_n WHERE n < 100000;
INSERT INTO invoice_items (invoice_id, batch_id, product_name, prescription_type, batch_number, expiry_date, quantity, returned_quantity, mrp, rate, purchase_price, discount_percent, gst_rate, taxable, cgst, sgst, igst)
  SELECT 1000 + n % 100000, 1000 + n % 2000, CONCAT('Medicine ', n % 500), 'SCHEDULE_H', CONCAT('L', n % 2000), CURDATE() + INTERVAL 1 YEAR, 10, 0, 100, 75, 30, 0, 5, 750, 18.75, 18.75, 0 FROM load_n;
INSERT INTO payments (invoice_id, amount, mode, created_by, created_at) SELECT id, paid, 'CASH', 'load', created_at FROM invoices WHERE paid > 0 AND number LIKE 'LOAD-%';
INSERT INTO stock_movements (batch_id, change_qty, balance, reason, reference, created_by, created_at) SELECT 1000 + n % 2000, -10, 100000, 'SALE', CONCAT('LOAD-', n % 100000), 'load', NOW() - INTERVAL (299999 - n) * 3 MINUTE FROM load_n;
INSERT INTO sales_orders (id, number, kind, user_id, customer_id, status, taxable, gst, created_at) SELECT 1000 + n, CONCAT('LSO-', n), 'ORDER', 1005 + n % 100, 1000 + n % 5000, ELT(1 + n % 5, 'CLOSED', 'CLOSED', 'CLOSED', 'APPROVED', 'CLOSED'), 2250, 112.5, NOW() - INTERVAL (49999 - n) * 20 MINUTE FROM load_n WHERE n < 50000;
INSERT INTO order_items (order_id, product_id, quantity, rate, discount_percent, gst_rate, taxable) SELECT 1000 + n % 50000, 1000 + n % 500, 10, 75, 0, 5, 750 FROM load_n WHERE n < 150000;
INSERT INTO visits (id, user_id, client_id, day, doctor_id, planned, check_in_at, check_out_at, flags, received_at) SELECT 1000 + n, 1005 + n % 100, CONCAT('load-', n), CURDATE() - INTERVAL n DIV 1000 DAY, 1000 + n % 20000, 1, CURDATE() - INTERVAL n DIV 1000 DAY + INTERVAL 10 HOUR, CURDATE() - INTERVAL n DIV 1000 DAY + INTERVAL 620 MINUTE, '', NOW() FROM load_n WHERE n < 300000;
INSERT INTO attendance (user_id, day, start_at, received_at) SELECT 1005 + n % 100, CURDATE() - INTERVAL n DIV 100 DAY, CURDATE() - INTERVAL n DIV 100 DAY + INTERVAL 9 HOUR, NOW() FROM load_n WHERE n < 30000;
INSERT INTO stockist_statements (customer_id, month, product_id, opening, received, sold, closing, rate, rep_id, territory_id, reported_by, reported_at)
  SELECT 1000 + 20 * (n % 250), DATE_FORMAT(CURDATE() - INTERVAL n DIV 12500 MONTH, '%Y-%m-01'), 1000 + (n DIV 250) % 50, 100, 50, 60, 90, 68, 1005 + 20 * (n % 5), 1005 + 20 * (n % 5), 1000, NOW() FROM load_n WHERE n < 150000;
DROP TABLE load_n;
SET FOREIGN_KEY_CHECKS = 1;
ANALYZE TABLE invoices, invoice_items, visits, sales_orders, order_items, customers, doctors, stock_movements, payments, stockist_statements;
