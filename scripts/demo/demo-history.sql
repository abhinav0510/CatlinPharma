-- Gives the demo company three months of past. The software itself refuses to back-date records, so this works on the database of demo.ps1 only.
SET SESSION cte_max_recursion_depth = 10000;
-- Orders run evenly over the last 88 days; invoices and payments follow their order
CREATE TABLE demo_when AS SELECT id, NOW() - INTERVAL ROUND((1 - PERCENT_RANK() OVER (ORDER BY id)) * 88 * 1440) MINUTE AS at FROM sales_orders WHERE kind = 'ORDER';
ALTER TABLE demo_when ADD PRIMARY KEY (id);
UPDATE sales_orders o JOIN demo_when w ON w.id = o.id SET o.created_at = w.at, o.decided_at = IF(o.decided_at IS NULL, NULL, LEAST(NOW(), w.at + INTERVAL 3 HOUR));
UPDATE invoices i JOIN demo_when w ON w.id = i.order_id SET i.created_at = LEAST(NOW(), w.at + INTERVAL 1 DAY);
UPDATE payments p JOIN invoices i ON i.id = p.invoice_id SET p.created_at = LEAST(NOW(), i.created_at + INTERVAL p.id % 12 DAY);
UPDATE stock_movements m JOIN invoices i ON i.number = m.reference SET m.created_at = i.created_at;
UPDATE stock_movements SET created_at = NOW() - INTERVAL 92 DAY WHERE supplier = 'Opening stock';
UPDATE customers SET created_at = NOW() - INTERVAL 100 - id % 70 DAY;
DROP TABLE demo_when;

-- Field work of the last 88 days, without Sundays: seven doctors and two shops a day
CREATE TABLE demo_day (day DATE PRIMARY KEY);
INSERT INTO demo_day WITH RECURSIVE d AS (SELECT CURDATE() - INTERVAL 88 DAY AS day UNION ALL SELECT day + INTERVAL 1 DAY FROM d WHERE day < CURDATE() - INTERVAL 1 DAY) SELECT day FROM d WHERE DAYOFWEEK(day) <> 1;
INSERT INTO attendance (user_id, day, start_at, end_at, received_at) SELECT u.id, d.day, d.day + INTERVAL 540 + u.id % 20 MINUTE, d.day + INTERVAL 1080 MINUTE, d.day + INTERVAL 1080 MINUTE FROM users u JOIN demo_day d WHERE u.role = 'ROLE_MR' AND (u.id + DAYOFYEAR(d.day)) % 23 <> 0;
INSERT INTO visits (user_id, client_id, day, doctor_id, planned, check_in_at, check_out_at, flags, outcome, notes, received_at)
  SELECT a.user_id, UUID(), a.day, d.id, (d.id + DAYOFYEAR(a.day)) % 5 <> 0, a.day + INTERVAL 570 + d.n * 32 MINUTE, a.day + INTERVAL 582 + d.n * 32 + d.id % 9 MINUTE, '', 'MET', ELT(1 + (d.id + DAYOFYEAR(a.day)) % 4, 'Discussed the study', 'Wants samples', 'Prescribes regularly', 'Asked about the price'), a.day + INTERVAL 1080 MINUTE
  FROM attendance a JOIN (SELECT id, assigned_rep_id, ROW_NUMBER() OVER (PARTITION BY assigned_rep_id ORDER BY id) - 1 AS n FROM doctors) d ON d.assigned_rep_id = a.user_id WHERE a.day < CURDATE() AND d.n < 12 AND (d.n + DAYOFYEAR(a.day)) % 3 <> 0 AND (a.user_id * 7 + d.n * 3 + DAYOFYEAR(a.day)) % 9 <> 0;
INSERT INTO visits (user_id, client_id, day, customer_id, planned, check_in_at, check_out_at, flags, outcome, received_at)
  SELECT a.user_id, UUID(), a.day, c.id, 1, a.day + INTERVAL 980 + c.n * 8 MINUTE, a.day + INTERVAL 986 + c.n * 8 MINUTE, IF((c.id + DAYOFYEAR(a.day)) % 29 = 0, 'FAR_AWAY', ''), 'ORDER_TAKEN', a.day + INTERVAL 1080 MINUTE
  FROM attendance a JOIN (SELECT id, assigned_rep_id, ROW_NUMBER() OVER (PARTITION BY assigned_rep_id ORDER BY id) - 1 AS n FROM customers) c ON c.assigned_rep_id = a.user_id WHERE a.day < CURDATE() AND (c.n + DAYOFYEAR(a.day)) % 5 = 0;
INSERT INTO visit_products (visit_id, product_id, response) SELECT v.id, p.id, ELT(1 + v.id % 3, 'POSITIVE', 'POSITIVE', 'NEUTRAL') FROM visits v JOIN (SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS n FROM products) p ON p.n = v.id % 6 WHERE v.doctor_id IS NOT NULL AND v.day < CURDATE();
DROP TABLE demo_day;

-- Tour plans and day reports that match those visits; the reports of the last two days still wait for the manager
INSERT INTO tour_plans (user_id, month, status, submitted_at, decided_by, decided_at) SELECT DISTINCT user_id, DATE_FORMAT(day, '%Y-%m-01'), 'APPROVED', day - INTERVAL 5 DAY, 'meera@demo.test', day - INTERVAL 3 DAY FROM (SELECT user_id, MIN(day) AS day FROM visits GROUP BY user_id, DATE_FORMAT(day, '%Y-%m-01')) v;
INSERT INTO tour_plan_entries (plan_id, day, activity, doctor_id, customer_id) SELECT p.id, v.day, 'VISIT', v.doctor_id, v.customer_id FROM visits v JOIN tour_plans p ON p.user_id = v.user_id AND p.month = DATE_FORMAT(v.day, '%Y-%m-01') WHERE v.planned;
INSERT INTO tour_plan_entries (plan_id, day, activity, doctor_id) SELECT p.id, v.day, 'VISIT', d.id FROM tour_plans p JOIN (SELECT DISTINCT user_id, day FROM visits) v ON v.user_id = p.user_id AND p.month = DATE_FORMAT(v.day, '%Y-%m-01') JOIN doctors d ON d.assigned_rep_id = p.user_id
  WHERE (d.id + DAYOFYEAR(v.day)) % 11 = 0 AND NOT EXISTS (SELECT 1 FROM visits x WHERE x.user_id = p.user_id AND x.day = v.day AND x.doctor_id = d.id);
INSERT INTO tour_plan_entries (plan_id, day, activity, doctor_id) SELECT p.id, CURDATE(), 'VISIT', d.id FROM tour_plans p JOIN (SELECT id, assigned_rep_id, ROW_NUMBER() OVER (PARTITION BY assigned_rep_id ORDER BY id) AS n FROM doctors) d ON d.assigned_rep_id = p.user_id WHERE p.month = DATE_FORMAT(CURDATE(), '%Y-%m-01') AND d.n BETWEEN 5 AND 9
  AND NOT EXISTS (SELECT 1 FROM tour_plan_entries x WHERE x.plan_id = p.id AND x.day = CURDATE() AND x.doctor_id = d.id);
INSERT INTO day_reports (user_id, day, summary, status, submitted_at, decided_by, decided_at) SELECT user_id, day, 'All planned calls done', IF(day < CURDATE() - INTERVAL 2 DAY, 'APPROVED', 'SUBMITTED'), end_at, IF(day < CURDATE() - INTERVAL 2 DAY, 'meera@demo.test', NULL), IF(day < CURDATE() - INTERVAL 2 DAY, end_at + INTERVAL 14 HOUR, NULL) FROM attendance WHERE day < CURDATE() AND ((user_id + DAYOFYEAR(day)) % 31 <> 0 OR user_id = (SELECT id FROM users WHERE email = 'ravi@demo.test'));

-- The visits of today were entered minutes ago; one warning stays, to show what a manager sees
UPDATE visits SET received_at = check_out_at, flags = '' WHERE day = CURDATE();
UPDATE visits SET flags = 'FAR_AWAY', distance_m = 2400 WHERE day = CURDATE() ORDER BY id DESC LIMIT 1;
UPDATE notifications SET read_at = created_at WHERE id NOT IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY id DESC) AS n FROM notifications) x WHERE n <= 2);
INSERT INTO backup_log (finished_at, kilobytes, offsite) VALUES (CURDATE(), 5120, 1);
