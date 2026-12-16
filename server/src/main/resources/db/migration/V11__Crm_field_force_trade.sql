-- Only adds tables and columns; existing records keep their meaning.

ALTER TABLE users
  MODIFY role ENUM('ROLE_SUPER_ADMIN','ROLE_ADMIN','ROLE_MANAGER','ROLE_MR','ROLE_QUALITY','ROLE_PRODUCTION','ROLE_BILLING','ROLE_EDITOR') NOT NULL,
  ADD COLUMN extra_roles VARCHAR(200) DEFAULT NULL,
  ADD COLUMN is_active BIT(1) NOT NULL DEFAULT b'1';

-- ---- organisation ----
CREATE TABLE divisions (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A tree: zone > region > area > territory, or whatever levels the company uses (setting crm_levels)
CREATE TABLE org_units (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  parent_id BIGINT DEFAULT NULL,
  level VARCHAR(40) NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE KEY uk_unit (level, name),
  CONSTRAINT fk_unit_parent FOREIGN KEY (parent_id) REFERENCES org_units (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE staff_profiles (
  user_id BIGINT NOT NULL PRIMARY KEY,
  employee_code VARCHAR(50) DEFAULT NULL UNIQUE,
  designation VARCHAR(100) DEFAULT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  joined_on DATE DEFAULT NULL,
  manager_id BIGINT DEFAULT NULL,
  division_id BIGINT DEFAULT NULL,
  unit_id BIGINT DEFAULT NULL,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_profile_manager FOREIGN KEY (manager_id) REFERENCES users (id),
  CONSTRAINT fk_profile_division FOREIGN KEY (division_id) REFERENCES divisions (id),
  CONSTRAINT fk_profile_unit FOREIGN KEY (unit_id) REFERENCES org_units (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- metric: SALES (rupees before tax), DOCTOR_VISITS, CHEMIST_VISITS (per month), DAILY_VISITS (per working day)
CREATE TABLE targets (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  month DATE NOT NULL,
  metric VARCHAR(20) NOT NULL,
  value DECIMAL(14,2) NOT NULL,
  UNIQUE KEY uk_target (user_id, month, metric),
  CONSTRAINT fk_target_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- customers and doctors ----
-- Customers are trade partners that can be invoiced. Doctors are not customers and have their own table.
ALTER TABLE customers
  ADD COLUMN contact_person VARCHAR(255) DEFAULT NULL,
  ADD COLUMN city VARCHAR(100) DEFAULT NULL,
  ADD COLUMN pincode VARCHAR(10) DEFAULT NULL,
  ADD COLUMN license_expiry DATE DEFAULT NULL,
  ADD COLUMN territory_id BIGINT DEFAULT NULL,
  ADD COLUMN assigned_rep_id BIGINT DEFAULT NULL,
  ADD COLUMN supplied_by_id BIGINT DEFAULT NULL,
  ADD COLUMN latitude DECIMAL(9,6) DEFAULT NULL,
  ADD COLUMN longitude DECIMAL(9,6) DEFAULT NULL,
  ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN user_id BIGINT DEFAULT NULL,
  ADD COLUMN decided_by VARCHAR(255) DEFAULT NULL,
  ADD COLUMN decided_at DATETIME(6) DEFAULT NULL,
  ADD COLUMN decision_note VARCHAR(500) DEFAULT NULL,
  ADD CONSTRAINT fk_customer_unit FOREIGN KEY (territory_id) REFERENCES org_units (id),
  ADD CONSTRAINT fk_customer_rep FOREIGN KEY (assigned_rep_id) REFERENCES users (id),
  ADD CONSTRAINT fk_customer_supplier FOREIGN KEY (supplied_by_id) REFERENCES customers (id),
  ADD CONSTRAINT fk_customer_creator FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE doctors (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  speciality VARCHAR(100) DEFAULT NULL,
  qualification VARCHAR(100) DEFAULT NULL,
  registration_number VARCHAR(50) DEFAULT NULL,
  council VARCHAR(100) DEFAULT NULL,
  grade CHAR(1) DEFAULT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  email VARCHAR(255) DEFAULT NULL,
  address VARCHAR(500) DEFAULT NULL,
  city VARCHAR(100) DEFAULT NULL,
  territory_id BIGINT DEFAULT NULL,
  assigned_rep_id BIGINT DEFAULT NULL,
  latitude DECIMAL(9,6) DEFAULT NULL,
  longitude DECIMAL(9,6) DEFAULT NULL,
  is_active BIT(1) NOT NULL DEFAULT b'1',
  created_at DATETIME(6) NOT NULL,
  UNIQUE KEY uk_doctor_registration (council, registration_number),
  CONSTRAINT fk_doctor_unit FOREIGN KEY (territory_id) REFERENCES org_units (id),
  CONSTRAINT fk_doctor_rep FOREIGN KEY (assigned_rep_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- A doctor practises at a clinic or hospital, or a pharmacy stands next to the practice
CREATE TABLE doctor_links (
  doctor_id BIGINT NOT NULL,
  customer_id BIGINT NOT NULL,
  relation VARCHAR(20) NOT NULL,
  PRIMARY KEY (doctor_id, customer_id),
  CONSTRAINT fk_link_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_link_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE leads (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  company VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255) DEFAULT NULL,
  phone VARCHAR(30) DEFAULT NULL,
  email VARCHAR(255) DEFAULT NULL,
  city VARCHAR(100) DEFAULT NULL,
  interest VARCHAR(1000) DEFAULT NULL,
  source VARCHAR(50) DEFAULT NULL,
  stage VARCHAR(20) NOT NULL DEFAULT 'NEW',
  expected_value DECIMAL(14,2) DEFAULT NULL,
  expected_on DATE DEFAULT NULL,
  lost_reason VARCHAR(500) DEFAULT NULL,
  inquiry_id BIGINT DEFAULT NULL UNIQUE,
  customer_id BIGINT DEFAULT NULL,
  created_at DATETIME(6) NOT NULL,
  closed_at DATETIME(6) DEFAULT NULL,
  CONSTRAINT fk_lead_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_lead_inquiry FOREIGN KEY (inquiry_id) REFERENCES inquiries (id) ON DELETE SET NULL,
  CONSTRAINT fk_lead_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Notes, calls and follow-ups with a doctor, a customer or a lead
CREATE TABLE interactions (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  doctor_id BIGINT DEFAULT NULL,
  customer_id BIGINT DEFAULT NULL,
  lead_id BIGINT DEFAULT NULL,
  kind VARCHAR(20) NOT NULL,
  note VARCHAR(2000) NOT NULL,
  follow_up_on DATE DEFAULT NULL,
  done_at DATETIME(6) DEFAULT NULL,
  created_at DATETIME(6) NOT NULL,
  KEY idx_follow_up (user_id, done_at, follow_up_on),
  CONSTRAINT fk_int_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_int_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_int_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE,
  CONSTRAINT fk_int_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Licence copies, receipts and promotional material. Kept here and not under /uploads, which is public.
CREATE TABLE documents (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  owner_type VARCHAR(20) NOT NULL,
  owner_id BIGINT NOT NULL,
  user_id BIGINT DEFAULT NULL,
  title VARCHAR(255) NOT NULL,
  content_type VARCHAR(50) NOT NULL,
  size INT NOT NULL,
  content MEDIUMBLOB NOT NULL,
  created_at DATETIME(6) NOT NULL,
  KEY idx_document_owner (owner_type, owner_id),
  CONSTRAINT fk_document_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE notifications (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  message VARCHAR(500) NOT NULL,
  link VARCHAR(255) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  read_at DATETIME(6) DEFAULT NULL,
  KEY idx_notification (user_id, read_at),
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- products ----
ALTER TABLE products
  ADD COLUMN brand VARCHAR(255) DEFAULT NULL,
  ADD COLUMN generic_name VARCHAR(255) DEFAULT NULL,
  ADD COLUMN dosage_form VARCHAR(50) DEFAULT NULL,
  ADD COLUMN strength VARCHAR(100) DEFAULT NULL,
  ADD COLUMN sku VARCHAR(64) DEFAULT NULL UNIQUE,
  ADD COLUMN division_id BIGINT DEFAULT NULL,
  ADD COLUMN variant_of_id BIGINT DEFAULT NULL,
  ADD COLUMN mrp DECIMAL(12,2) DEFAULT NULL,
  ADD COLUMN ptr DECIMAL(12,2) DEFAULT NULL,
  ADD COLUMN pts DECIMAL(12,2) DEFAULT NULL,
  ADD COLUMN sample_allowed BIT(1) NOT NULL DEFAULT b'0',
  ADD CONSTRAINT fk_product_division FOREIGN KEY (division_id) REFERENCES divisions (id),
  ADD CONSTRAINT fk_product_variant FOREIGN KEY (variant_of_id) REFERENCES products (id) ON DELETE SET NULL;

-- Outer packs: a box of 10 strips, a case of 200 strips. Stock and prices always count the single pack.
CREATE TABLE product_packs (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT NOT NULL,
  name VARCHAR(50) NOT NULL,
  units INT NOT NULL,
  barcode VARCHAR(64) DEFAULT NULL,
  UNIQUE KEY uk_pack (product_id, name),
  CONSTRAINT fk_pack_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- warehouses ----
CREATE TABLE warehouses (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  address VARCHAR(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
INSERT INTO warehouses (id, name) VALUES (1, 'Main warehouse');

ALTER TABLE stock_batches
  ADD COLUMN warehouse_id BIGINT NOT NULL DEFAULT 1,
  ADD UNIQUE KEY uk_batch_warehouse (product_id, batch_number, warehouse_id),
  DROP INDEX uk_batch,
  ADD CONSTRAINT fk_batch_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id);

-- ---- field force ----
CREATE TABLE attendance (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  day DATE NOT NULL,
  start_at DATETIME(6) NOT NULL,
  start_lat DECIMAL(9,6) DEFAULT NULL,
  start_lng DECIMAL(9,6) DEFAULT NULL,
  end_at DATETIME(6) DEFAULT NULL,
  end_lat DECIMAL(9,6) DEFAULT NULL,
  end_lng DECIMAL(9,6) DEFAULT NULL,
  received_at DATETIME(6) NOT NULL,
  UNIQUE KEY uk_attendance (user_id, day),
  CONSTRAINT fk_attendance_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE beats (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  name VARCHAR(100) NOT NULL,
  UNIQUE KEY uk_beat (user_id, name),
  CONSTRAINT fk_beat_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE beat_stops (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  beat_id BIGINT NOT NULL,
  doctor_id BIGINT DEFAULT NULL,
  customer_id BIGINT DEFAULT NULL,
  CONSTRAINT fk_stop_beat FOREIGN KEY (beat_id) REFERENCES beats (id) ON DELETE CASCADE,
  CONSTRAINT fk_stop_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_stop_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One plan per month; the weekly and the daily plan are views of the same entries
CREATE TABLE tour_plans (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  month DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  submitted_at DATETIME(6) DEFAULT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  UNIQUE KEY uk_plan (user_id, month),
  CONSTRAINT fk_plan_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE tour_plan_entries (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  plan_id BIGINT NOT NULL,
  day DATE NOT NULL,
  activity VARCHAR(20) NOT NULL,
  doctor_id BIGINT DEFAULT NULL,
  customer_id BIGINT DEFAULT NULL,
  note VARCHAR(255) DEFAULT NULL,
  KEY idx_entry_day (plan_id, day),
  CONSTRAINT fk_entry_plan FOREIGN KEY (plan_id) REFERENCES tour_plans (id) ON DELETE CASCADE,
  CONSTRAINT fk_entry_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE CASCADE,
  CONSTRAINT fk_entry_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- client_id comes from the phone, so a visit that is sent twice is stored once.
-- The other unique keys allow one visit per person and day, also for simultaneous requests.
CREATE TABLE visits (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  client_id VARCHAR(64) NOT NULL,
  day DATE NOT NULL,
  doctor_id BIGINT DEFAULT NULL,
  customer_id BIGINT DEFAULT NULL,
  planned BIT(1) NOT NULL,
  check_in_at DATETIME(6) NOT NULL,
  in_lat DECIMAL(9,6) DEFAULT NULL,
  in_lng DECIMAL(9,6) DEFAULT NULL,
  in_accuracy INT DEFAULT NULL,
  check_out_at DATETIME(6) DEFAULT NULL,
  out_lat DECIMAL(9,6) DEFAULT NULL,
  out_lng DECIMAL(9,6) DEFAULT NULL,
  distance_m INT DEFAULT NULL,
  flags VARCHAR(200) NOT NULL DEFAULT '',
  outcome VARCHAR(30) DEFAULT NULL,
  notes VARCHAR(2000) DEFAULT NULL,
  joint_with_id BIGINT DEFAULT NULL,
  received_at DATETIME(6) NOT NULL,
  UNIQUE KEY uk_visit_client (user_id, client_id),
  UNIQUE KEY uk_visit_doctor (user_id, day, doctor_id),
  UNIQUE KEY uk_visit_customer (user_id, day, customer_id),
  KEY idx_visit_day (day),
  CONSTRAINT fk_visit_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_visit_joint FOREIGN KEY (joint_with_id) REFERENCES users (id),
  CONSTRAINT fk_visit_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
  CONSTRAINT fk_visit_customer FOREIGN KEY (customer_id) REFERENCES customers (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Daily call report. Its approval is the approval of the day's visits.
CREATE TABLE day_reports (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  day DATE NOT NULL,
  summary VARCHAR(2000) DEFAULT NULL,
  status VARCHAR(20) NOT NULL,
  submitted_at DATETIME(6) NOT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  UNIQUE KEY uk_day_report (user_id, day),
  CONSTRAINT fk_report_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE leaves (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  kind VARCHAR(20) NOT NULL,
  from_day DATE NOT NULL,
  to_day DATE NOT NULL,
  reason VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  CONSTRAINT fk_leave_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE expenses (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  day DATE NOT NULL,
  kind VARCHAR(20) NOT NULL,
  from_place VARCHAR(100) DEFAULT NULL,
  to_place VARCHAR(100) DEFAULT NULL,
  distance_km DECIMAL(7,1) DEFAULT NULL,
  amount DECIMAL(12,2) NOT NULL,
  note VARCHAR(500) DEFAULT NULL,
  status VARCHAR(20) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  manager_by VARCHAR(255) DEFAULT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  payment_reference VARCHAR(100) DEFAULT NULL,
  paid_at DATETIME(6) DEFAULT NULL,
  KEY idx_expense_day (day),
  CONSTRAINT fk_expense_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Retail chemist prescription audit. Holds no patient data.
CREATE TABLE rcpa (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  day DATE NOT NULL,
  customer_id BIGINT NOT NULL,
  doctor_id BIGINT DEFAULT NULL,
  feedback VARCHAR(1000) DEFAULT NULL,
  demand VARCHAR(1000) DEFAULT NULL,
  created_at DATETIME(6) NOT NULL,
  KEY idx_rcpa_day (day),
  CONSTRAINT fk_rcpa_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_rcpa_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_rcpa_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- product_id = our product that the observation is about; company empty = our own brand
CREATE TABLE rcpa_items (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  rcpa_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  brand VARCHAR(255) NOT NULL,
  company VARCHAR(255) DEFAULT NULL,
  quantity INT NOT NULL,
  value DECIMAL(12,2) DEFAULT NULL,
  CONSTRAINT fk_ritem_rcpa FOREIGN KEY (rcpa_id) REFERENCES rcpa (id) ON DELETE CASCADE,
  CONSTRAINT fk_ritem_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- promotion and samples ----
CREATE TABLE campaigns (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  objective VARCHAR(1000) DEFAULT NULL,
  from_day DATE NOT NULL,
  to_day DATE NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE promo_materials (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(255) NOT NULL,
  kind VARCHAR(20) NOT NULL,
  product_id BIGINT NOT NULL,
  campaign_id BIGINT DEFAULT NULL,
  version INT NOT NULL DEFAULT 1,
  replaces_id BIGINT DEFAULT NULL,
  claim_reference VARCHAR(1000) NOT NULL,
  valid_until DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  created_at DATETIME(6) NOT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  CONSTRAINT fk_material_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_material_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_material_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns (id),
  CONSTRAINT fk_material_previous FOREIGN KEY (replaces_id) REFERENCES promo_materials (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE visit_products (
  visit_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  material_id BIGINT DEFAULT NULL,
  response VARCHAR(20) DEFAULT NULL,
  PRIMARY KEY (visit_id, product_id),
  CONSTRAINT fk_vp_visit FOREIGN KEY (visit_id) REFERENCES visits (id),
  CONSTRAINT fk_vp_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_vp_material FOREIGN KEY (material_id) REFERENCES promo_materials (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sample_requests (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  purpose VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  batch_id BIGINT DEFAULT NULL,
  dispatched_by VARCHAR(255) DEFAULT NULL,
  dispatched_at DATETIME(6) DEFAULT NULL,
  dispatch_reference VARCHAR(100) DEFAULT NULL,
  received_at DATETIME(6) DEFAULT NULL,
  returned_quantity INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_sample_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_sample_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_sample_batch FOREIGN KEY (batch_id) REFERENCES stock_batches (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sample_distributions (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  request_id BIGINT NOT NULL,
  visit_id BIGINT NOT NULL,
  doctor_id BIGINT NOT NULL,
  day DATE NOT NULL,
  quantity INT NOT NULL,
  UNIQUE KEY uk_distribution (visit_id, request_id),
  CONSTRAINT fk_dist_request FOREIGN KEY (request_id) REFERENCES sample_requests (id),
  CONSTRAINT fk_dist_visit FOREIGN KEY (visit_id) REFERENCES visits (id),
  CONSTRAINT fk_dist_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- orders, schemes, distributors ----
-- kind: PERCENT, FREE_GOODS (free_product_id = another product makes it a bundle). Slabs are several schemes with rising min_quantity.
CREATE TABLE schemes (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  kind VARCHAR(20) NOT NULL,
  product_id BIGINT DEFAULT NULL,
  min_quantity INT NOT NULL,
  discount_percent DECIMAL(5,2) DEFAULT NULL,
  free_quantity INT DEFAULT NULL,
  free_product_id BIGINT DEFAULT NULL,
  customer_types VARCHAR(200) NOT NULL,
  from_day DATE NOT NULL,
  to_day DATE NOT NULL,
  tax_note VARCHAR(500) NOT NULL,
  status VARCHAR(20) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  CONSTRAINT fk_scheme_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_scheme_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_scheme_free FOREIGN KEY (free_product_id) REFERENCES products (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- supplier_id empty: the company delivers (primary sale). Set: that stockist delivers (secondary order, never invoiced here).
CREATE TABLE sales_orders (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(16) NOT NULL UNIQUE,
  kind VARCHAR(10) NOT NULL,
  user_id BIGINT NOT NULL,
  customer_id BIGINT NOT NULL,
  supplier_id BIGINT DEFAULT NULL,
  lead_id BIGINT DEFAULT NULL,
  quote_id BIGINT DEFAULT NULL UNIQUE,
  status VARCHAR(20) NOT NULL,
  taxable DECIMAL(14,2) NOT NULL,
  gst DECIMAL(14,2) NOT NULL,
  valid_until DATE DEFAULT NULL,
  notes VARCHAR(500) DEFAULT NULL,
  created_at DATETIME(6) NOT NULL,
  decided_by VARCHAR(255) DEFAULT NULL,
  decided_at DATETIME(6) DEFAULT NULL,
  decision_note VARCHAR(500) DEFAULT NULL,
  KEY idx_order_created (created_at),
  CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_order_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_order_supplier FOREIGN KEY (supplier_id) REFERENCES customers (id),
  CONSTRAINT fk_order_lead FOREIGN KEY (lead_id) REFERENCES leads (id),
  CONSTRAINT fk_order_quote FOREIGN KEY (quote_id) REFERENCES sales_orders (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE order_items (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  rate DECIMAL(12,2) NOT NULL,
  manual_discount DECIMAL(5,2) NOT NULL DEFAULT 0,
  discount_percent DECIMAL(5,2) NOT NULL,
  gst_rate DECIMAL(5,2) NOT NULL,
  taxable DECIMAL(14,2) NOT NULL,
  scheme_id BIGINT DEFAULT NULL,
  CONSTRAINT fk_oitem_order FOREIGN KEY (order_id) REFERENCES sales_orders (id),
  CONSTRAINT fk_oitem_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_oitem_scheme FOREIGN KEY (scheme_id) REFERENCES schemes (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Representative and territory are copied at the time of sale: moving a customer must not move past sales
ALTER TABLE invoices
  ADD COLUMN order_id BIGINT DEFAULT NULL,
  ADD COLUMN rep_id BIGINT DEFAULT NULL,
  ADD COLUMN territory_id BIGINT DEFAULT NULL,
  ADD CONSTRAINT fk_invoice_order FOREIGN KEY (order_id) REFERENCES sales_orders (id),
  ADD CONSTRAINT fk_invoice_rep FOREIGN KEY (rep_id) REFERENCES users (id),
  ADD CONSTRAINT fk_invoice_unit FOREIGN KEY (territory_id) REFERENCES org_units (id);
ALTER TABLE invoice_items
  ADD COLUMN order_item_id BIGINT DEFAULT NULL,
  ADD CONSTRAINT fk_item_order_item FOREIGN KEY (order_item_id) REFERENCES order_items (id);

-- Stock and sales as REPORTED by a stockist for a month. sold = secondary sales. Never mixed with our own stock.
CREATE TABLE stockist_statements (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  month DATE NOT NULL,
  product_id BIGINT NOT NULL,
  opening INT NOT NULL,
  received INT NOT NULL,
  sold INT NOT NULL,
  closing INT NOT NULL,
  rate DECIMAL(12,2) NOT NULL,
  rep_id BIGINT DEFAULT NULL,
  territory_id BIGINT DEFAULT NULL,
  reported_by VARCHAR(255) NOT NULL,
  reported_at DATETIME(6) NOT NULL,
  UNIQUE KEY uk_statement (customer_id, month, product_id),
  CONSTRAINT fk_statement_customer FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT fk_statement_product FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT fk_statement_rep FOREIGN KEY (rep_id) REFERENCES users (id),
  CONSTRAINT fk_statement_unit FOREIGN KEY (territory_id) REFERENCES org_units (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ---- connector ----
CREATE TABLE webhooks (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  url VARCHAR(500) NOT NULL,
  secret VARCHAR(100) NOT NULL,
  events VARCHAR(500) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE webhook_deliveries (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  webhook_id BIGINT NOT NULL,
  event VARCHAR(50) NOT NULL,
  payload TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'WAITING',
  attempts INT NOT NULL DEFAULT 0,
  next_at DATETIME(6) NOT NULL,
  last_error VARCHAR(500) DEFAULT NULL,
  created_at DATETIME(6) NOT NULL,
  KEY idx_delivery (status, next_at),
  CONSTRAINT fk_delivery_webhook FOREIGN KEY (webhook_id) REFERENCES webhooks (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
