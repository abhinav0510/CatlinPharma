-- About two years of work of a company with 100 representatives, for speed tests.
-- WRITES TEST DATA: only into a scratch database whose tables the server has already created.
-- psql -U postgres -d <scratch database> -f scripts/qa/load-data.sql
-- Afterwards: node scripts/qa/load-check.mjs <server url> <super admin e-mail> <password>
\set ON_ERROR_STOP on
SET search_path TO pharma, public, extensions;
SET session_replication_role = replica; -- no checks of foreign keys: everything below belongs together
CREATE TEMP TABLE load_n AS SELECT generate_series(0, 299999) AS n;
CREATE FUNCTION pg_temp.elt(i bigint, VARIADIC t text[]) RETURNS text LANGUAGE sql IMMUTABLE AS 'SELECT t[i]';

INSERT INTO org_units (id, parent_id, level, name) SELECT 1000 + n, CASE WHEN n >= 5 THEN 1000 + n % 5 END, CASE WHEN n < 5 THEN 'Zone' ELSE 'Territory' END, CONCAT('Load area ', n) FROM load_n WHERE n < 105;
-- The sign-in of every test person is the password of the super admin who was created first
INSERT INTO users (id, created_at, email, name, password, role, is_active) SELECT 1000 + n, LOCALTIMESTAMP, CONCAT('load', n, '@qa.test'), CONCAT('Person ', n), (SELECT password FROM users ORDER BY id LIMIT 1), CASE WHEN n < 5 THEN 'ROLE_MANAGER' ELSE 'ROLE_MR' END, TRUE FROM load_n WHERE n < 105;
INSERT INTO staff_profiles (user_id, manager_id, unit_id) SELECT 1000 + n, CASE WHEN n >= 5 THEN 1000 + n % 5 END, 1000 + n FROM load_n WHERE n < 105;
INSERT INTO categories (id, name, slug) VALUES (1000, 'Load', 'load');
INSERT INTO products (id, name, category_id, is_active, hsn_code, gst_rate, mrp, ptr, pts, pack_size, prescription_type) SELECT 1000 + n, CONCAT('Medicine ', n), 1000, TRUE, '30049099', 5, 100, 75, 68, '10 tablets', 'SCHEDULE_H' FROM load_n WHERE n < 500;
INSERT INTO stock_batches (id, product_id, batch_number, expiry_date, quantity, mrp, purchase_price, trade_price, warehouse_id) SELECT 1000 + n, 1000 + n % 500, CONCAT('L', n), CURRENT_DATE + (30 + n % 700) * INTERVAL '1 day', 100000, 100, 30, 75, 1 FROM load_n WHERE n < 2000;
INSERT INTO customers (id, name, type, phone, city, state_code, credit_limit, is_active, created_at, status, territory_id, assigned_rep_id) SELECT 1000 + n, CONCAT('Customer ', n), CASE WHEN n % 20 = 0 THEN 'STOCKIST' ELSE 'PHARMACY' END, CONCAT('98', lpad(CAST(n AS text), 8, '0')), CONCAT('City ', n % 90), '07', 100000, TRUE, LOCALTIMESTAMP - (n % 700) * INTERVAL '1 day', 'APPROVED', 1005 + n % 100, 1005 + n % 100 FROM load_n WHERE n < 5000;
INSERT INTO doctors (id, name, speciality, grade, phone, city, territory_id, assigned_rep_id, is_active, created_at) SELECT 1000 + n, CONCAT('Dr Load ', n), 'Physician', pg_temp.elt(1 + n % 3, 'A', 'B', 'C'), CONCAT('97', lpad(CAST(n AS text), 8, '0')), CONCAT('City ', n % 90), 1005 + n % 100, 1005 + n % 100, TRUE, LOCALTIMESTAMP FROM load_n WHERE n < 20000;
INSERT INTO invoices (id, number, created_at, created_by, status, title, seller_name, customer_id, customer_name, customer_phone, prices_include_tax, taxable, cgst, sgst, igst, round_off, total, paid, returned, rep_id, territory_id)
  SELECT 1000 + n, CONCAT('LOAD-', n), LOCALTIMESTAMP - ((99999 - n) * 10) * INTERVAL '1 minute', 'load', 'ISSUED', 'Tax invoice', 'Load', 1000 + n % 5000, CONCAT('Customer ', n % 5000), CONCAT('98', lpad(CAST(n % 5000 AS text), 8, '0')), FALSE, 2250, 56.25, 56.25, 0, 0.5, 2363, CASE WHEN n % 10 = 0 THEN 0 ELSE 2363 END, 0, 1005 + n % 100, 1005 + n % 100 FROM load_n WHERE n < 100000;
INSERT INTO invoice_items (invoice_id, batch_id, product_name, prescription_type, batch_number, expiry_date, quantity, returned_quantity, mrp, rate, purchase_price, discount_percent, gst_rate, taxable, cgst, sgst, igst)
  SELECT 1000 + n % 100000, 1000 + n % 2000, CONCAT('Medicine ', n % 500), 'SCHEDULE_H', CONCAT('L', n % 2000), CURRENT_DATE + (1) * INTERVAL '1 year', 10, 0, 100, 75, 30, 0, 5, 750, 18.75, 18.75, 0 FROM load_n;
INSERT INTO payments (invoice_id, amount, mode, created_by, created_at) SELECT id, paid, 'CASH', 'load', created_at FROM invoices WHERE paid > 0 AND number LIKE 'LOAD-%';
INSERT INTO stock_movements (batch_id, change_qty, balance, reason, reference, created_by, created_at) SELECT 1000 + n % 2000, -10, 100000, 'SALE', CONCAT('LOAD-', n % 100000), 'load', LOCALTIMESTAMP - ((299999 - n) * 3) * INTERVAL '1 minute' FROM load_n;
INSERT INTO sales_orders (id, number, kind, user_id, customer_id, status, taxable, gst, created_at) SELECT 1000 + n, CONCAT('LSO-', n), 'ORDER', 1005 + n % 100, 1000 + n % 5000, pg_temp.elt(1 + n % 5, 'CLOSED', 'CLOSED', 'CLOSED', 'APPROVED', 'CLOSED'), 2250, 112.5, LOCALTIMESTAMP - ((49999 - n) * 20) * INTERVAL '1 minute' FROM load_n WHERE n < 50000;
INSERT INTO order_items (order_id, product_id, quantity, rate, discount_percent, gst_rate, taxable) SELECT 1000 + n % 50000, 1000 + n % 500, 10, 75, 0, 5, 750 FROM load_n WHERE n < 150000;
INSERT INTO visits (id, user_id, client_id, day, doctor_id, planned, check_in_at, check_out_at, flags, received_at) SELECT 1000 + n, 1005 + n % 100, CONCAT('load-', n), CURRENT_DATE - (n / 1000) * INTERVAL '1 day', 1000 + n % 20000, TRUE, CURRENT_DATE - (n / 1000) * INTERVAL '1 day' + (10) * INTERVAL '1 hour', CURRENT_DATE - (n / 1000) * INTERVAL '1 day' + (620) * INTERVAL '1 minute', '', LOCALTIMESTAMP FROM load_n WHERE n < 300000;
INSERT INTO attendance (user_id, day, start_at, received_at) SELECT 1005 + n % 100, CURRENT_DATE - (n / 100) * INTERVAL '1 day', CURRENT_DATE - (n / 100) * INTERVAL '1 day' + (9) * INTERVAL '1 hour', LOCALTIMESTAMP FROM load_n WHERE n < 30000;
INSERT INTO stockist_statements (customer_id, month, product_id, opening, received, sold, closing, rate, rep_id, territory_id, reported_by, reported_at)
  SELECT 1000 + 20 * (n % 250), date_trunc('month', CURRENT_DATE - (n / 12500) * INTERVAL '1 month'), 1000 + (n / 250) % 50, 100, 50, 60, 90, 68, 1005 + 20 * (n % 5), 1005 + 20 * (n % 5), 1000, LOCALTIMESTAMP FROM load_n WHERE n < 150000;
SET session_replication_role = DEFAULT;
ANALYZE;
