-- Gives the demo company three months of past. The software itself refuses to back-date records, so this works on the database of demo.ps1 only.
\set ON_ERROR_STOP on
SET search_path TO pharma, public, extensions;
CREATE FUNCTION pg_temp.elt(i bigint, VARIADIC t text[]) RETURNS text LANGUAGE sql IMMUTABLE AS 'SELECT t[i]';
-- Orders run evenly over the last 88 days; invoices and payments follow their order
CREATE TEMP TABLE demo_when AS SELECT id, LOCALTIMESTAMP - ((1 - PERCENT_RANK() OVER (ORDER BY id)) * 88) * INTERVAL '1 day' AS at FROM sales_orders WHERE kind = 'ORDER';
ALTER TABLE demo_when ADD PRIMARY KEY (id);
UPDATE sales_orders o SET created_at = w.at, decided_at = CASE WHEN o.decided_at IS NOT NULL THEN LEAST(LOCALTIMESTAMP, w.at + INTERVAL '3 hours') END FROM demo_when w WHERE w.id = o.id;
UPDATE invoices i SET created_at = LEAST(LOCALTIMESTAMP, w.at + INTERVAL '1 day') FROM demo_when w WHERE w.id = i.order_id;
UPDATE payments p SET created_at = LEAST(LOCALTIMESTAMP, i.created_at + (p.id % 12) * INTERVAL '1 day') FROM invoices i WHERE i.id = p.invoice_id;
UPDATE stock_movements m SET created_at = i.created_at FROM invoices i WHERE i.number = m.reference;
UPDATE stock_movements SET created_at = LOCALTIMESTAMP - INTERVAL '92 days' WHERE supplier = 'Opening stock';
UPDATE customers SET created_at = LOCALTIMESTAMP - (100 - id % 70) * INTERVAL '1 day';

-- Field work of the last 88 days, without Sundays: seven doctors and two shops a day
CREATE TEMP TABLE demo_day AS SELECT CAST(d AS date) AS day FROM generate_series(CURRENT_DATE - 88, CURRENT_DATE - 1, INTERVAL '1 day') d WHERE EXTRACT(DOW FROM d) <> 0;
INSERT INTO attendance (user_id, day, start_at, end_at, received_at) SELECT u.id, d.day, d.day + (540 + u.id % 20) * INTERVAL '1 minute', d.day + (1080) * INTERVAL '1 minute', d.day + (1080) * INTERVAL '1 minute' FROM users u CROSS JOIN demo_day d WHERE u.role = 'ROLE_MR' AND (u.id + CAST(EXTRACT(DOY FROM d.day) AS integer)) % 23 <> 0;
INSERT INTO visits (user_id, client_id, day, doctor_id, planned, check_in_at, check_out_at, flags, outcome, notes, received_at)
  SELECT a.user_id, CAST(gen_random_uuid() AS text), a.day, d.id, (d.id + CAST(EXTRACT(DOY FROM a.day) AS integer)) % 5 <> 0, a.day + (570 + d.n * 32) * INTERVAL '1 minute', a.day + (582 + d.n * 32 + d.id % 9) * INTERVAL '1 minute', '', 'MET', pg_temp.elt(1 + (d.id + CAST(EXTRACT(DOY FROM a.day) AS integer)) % 4, 'Discussed the study', 'Wants samples', 'Prescribes regularly', 'Asked about the price'), a.day + (1080) * INTERVAL '1 minute'
  FROM attendance a JOIN (SELECT id, assigned_rep_id, ROW_NUMBER() OVER (PARTITION BY assigned_rep_id ORDER BY id) - 1 AS n FROM doctors) d ON d.assigned_rep_id = a.user_id WHERE a.day < CURRENT_DATE AND d.n < 12 AND (d.n + CAST(EXTRACT(DOY FROM a.day) AS integer)) % 3 <> 0 AND (a.user_id * 7 + d.n * 3 + CAST(EXTRACT(DOY FROM a.day) AS integer)) % 9 <> 0;
INSERT INTO visits (user_id, client_id, day, customer_id, planned, check_in_at, check_out_at, flags, outcome, received_at)
  SELECT a.user_id, CAST(gen_random_uuid() AS text), a.day, c.id, TRUE, a.day + (980 + c.n * 8) * INTERVAL '1 minute', a.day + (986 + c.n * 8) * INTERVAL '1 minute', CASE WHEN (c.id + CAST(EXTRACT(DOY FROM a.day) AS integer)) % 29 = 0 THEN 'FAR_AWAY' ELSE '' END, 'ORDER_TAKEN', a.day + (1080) * INTERVAL '1 minute'
  FROM attendance a JOIN (SELECT id, assigned_rep_id, ROW_NUMBER() OVER (PARTITION BY assigned_rep_id ORDER BY id) - 1 AS n FROM customers) c ON c.assigned_rep_id = a.user_id WHERE a.day < CURRENT_DATE AND (c.n + CAST(EXTRACT(DOY FROM a.day) AS integer)) % 5 = 0;
INSERT INTO visit_products (visit_id, product_id, response) SELECT v.id, p.id, pg_temp.elt(1 + v.id % 3, 'POSITIVE', 'POSITIVE', 'NEUTRAL') FROM visits v JOIN (SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS n FROM products) p ON p.n = v.id % 6 WHERE v.doctor_id IS NOT NULL AND v.day < CURRENT_DATE;

-- Tour plans and day reports that match those visits; the reports of the last two days still wait for the manager
INSERT INTO tour_plans (user_id, month, status, submitted_at, decided_by, decided_at) SELECT DISTINCT user_id, CAST(date_trunc('month', day) AS date), 'APPROVED', day - 5, 'meera@demo.test', day - 3 FROM (SELECT user_id, MIN(day) AS day FROM visits GROUP BY user_id, CAST(date_trunc('month', day) AS date)) v;
INSERT INTO tour_plan_entries (plan_id, day, activity, doctor_id, customer_id) SELECT p.id, v.day, 'VISIT', v.doctor_id, v.customer_id FROM visits v JOIN tour_plans p ON p.user_id = v.user_id AND p.month = CAST(date_trunc('month', v.day) AS date) WHERE v.planned;
INSERT INTO tour_plan_entries (plan_id, day, activity, doctor_id) SELECT p.id, v.day, 'VISIT', d.id FROM tour_plans p JOIN (SELECT DISTINCT user_id, day FROM visits) v ON v.user_id = p.user_id AND p.month = CAST(date_trunc('month', v.day) AS date) JOIN doctors d ON d.assigned_rep_id = p.user_id
  WHERE (d.id + CAST(EXTRACT(DOY FROM v.day) AS integer)) % 11 = 0 AND NOT EXISTS (SELECT 1 FROM visits x WHERE x.user_id = p.user_id AND x.day = v.day AND x.doctor_id = d.id);
INSERT INTO tour_plan_entries (plan_id, day, activity, doctor_id) SELECT p.id, CURRENT_DATE, 'VISIT', d.id FROM tour_plans p JOIN (SELECT id, assigned_rep_id, ROW_NUMBER() OVER (PARTITION BY assigned_rep_id ORDER BY id) AS n FROM doctors) d ON d.assigned_rep_id = p.user_id WHERE p.month = CAST(date_trunc('month', CURRENT_DATE) AS date) AND d.n BETWEEN 5 AND 9
  AND NOT EXISTS (SELECT 1 FROM tour_plan_entries x WHERE x.plan_id = p.id AND x.day = CURRENT_DATE AND x.doctor_id = d.id);
INSERT INTO day_reports (user_id, day, summary, status, submitted_at, decided_by, decided_at) SELECT user_id, day, 'All planned calls done', CASE WHEN day < CURRENT_DATE - 2 THEN 'APPROVED' ELSE 'SUBMITTED' END, end_at, CASE WHEN day < CURRENT_DATE - 2 THEN 'meera@demo.test' ELSE NULL END, CASE WHEN day < CURRENT_DATE - 2 THEN end_at + INTERVAL '14 hours' ELSE NULL END FROM attendance WHERE day < CURRENT_DATE AND ((user_id + CAST(EXTRACT(DOY FROM day) AS integer)) % 31 <> 0 OR user_id = (SELECT id FROM users WHERE email = 'ravi@demo.test'));

-- The visits of today were entered minutes ago; one warning stays, to show what a manager sees
UPDATE visits SET received_at = check_out_at, flags = '' WHERE day = CURRENT_DATE;
UPDATE visits SET flags = 'FAR_AWAY', distance_m = 2400 WHERE id = (SELECT MAX(id) FROM visits WHERE day = CURRENT_DATE);
UPDATE notifications SET read_at = created_at WHERE id NOT IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY id DESC) AS n FROM notifications) x WHERE n <= 2);
INSERT INTO backup_log (finished_at, kilobytes, offsite) VALUES (CURRENT_DATE, 5120, TRUE);
