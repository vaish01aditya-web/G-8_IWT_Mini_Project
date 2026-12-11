-- Central Perk PostgreSQL Schema

CREATE SEQUENCE IF NOT EXISTS order_token_seq START WITH 101 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS receipt_num_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS staff_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(80) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('cook', 'receptionist', 'admin')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  token_number VARCHAR(30) UNIQUE NOT NULL,
  table_number INTEGER NOT NULL CHECK (table_number >= 1 AND table_number <= 20),
  subtotal_inr NUMERIC(10, 2) NOT NULL,
  gst_inr NUMERIC(10, 2) NOT NULL,
  grand_total_inr NUMERIC(10, 2) NOT NULL,
  payment_method VARCHAR(100) NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID')),
  order_status VARCHAR(20) NOT NULL DEFAULT 'NEW' CHECK (order_status IN ('NEW', 'PREPARING', 'READY', 'COMPLETED')),
  marked_paid_by INTEGER REFERENCES staff_users(id) NULL,
  completed_by INTEGER REFERENCES staff_users(id) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_name VARCHAR(160) NOT NULL,
  category VARCHAR(60) NOT NULL,
  dietary_type VARCHAR(20) NOT NULL,
  variant VARCHAR(40) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_inr NUMERIC(10, 2) NOT NULL,
  line_total_inr NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS bills_receipts (
  id SERIAL PRIMARY KEY,
  receipt_number VARCHAR(40) UNIQUE NOT NULL,
  order_id INTEGER UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  token_number VARCHAR(30) NOT NULL,
  table_number INTEGER NOT NULL,
  transaction_ref VARCHAR(80) NOT NULL,
  payment_method VARCHAR(100) NOT NULL,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID')),
  subtotal_inr NUMERIC(10, 2) NOT NULL,
  gst_inr NUMERIC(10, 2) NOT NULL,
  grand_total_inr NUMERIC(10, 2) NOT NULL,
  items_snapshot JSONB NOT NULL,
  issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  paid_at TIMESTAMP NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_token ON orders(token_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_receipts_token ON bills_receipts(token_number);
CREATE INDEX IF NOT EXISTS idx_receipts_issued ON bills_receipts(issued_at DESC);
