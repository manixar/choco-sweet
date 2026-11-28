-- Chocobar database schema (PostgreSQL 15+)
-- Generated from db/schema.py — edit that file, not this one.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;  -- gen_random_uuid()

CREATE TYPE order_status AS ENUM ('awaiting_payment', 'paid', 'baking', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled');
CREATE TYPE delivery_method AS ENUM ('courier', 'pickup');
CREATE TYPE payment_method AS ENUM ('online', 'snappay', 'wallet');
CREATE TYPE payment_gateway AS ENUM ('zarinpal', 'snappay', 'wallet');
CREATE TYPE payment_status AS ENUM ('pending', 'verified', 'failed', 'refunded');
CREATE TYPE image_kind AS ENUM ('portrait', 'floating', 'thumb');

CREATE SEQUENCE order_number_seq START 1000;

CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY,
  mobile varchar(11) NOT NULL,
  first_name varchar(40),
  last_name varchar(60),
  birth_date varchar(10),
  birth_month smallint GENERATED ALWAYS AS (substring(birth_date from 6 for 2)::smallint) STORED,
  is_admin boolean NOT NULL DEFAULT false,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_mobile_key UNIQUE (mobile),
  CONSTRAINT users_mobile_format CHECK (mobile ~ '^09[0-9]{9}$'),
  CONSTRAINT users_birth_date_format CHECK (birth_date IS NULL OR birth_date ~ '^1[34][0-9]{2}/(0[1-9]|1[0-2])/(0[1-9]|[12][0-9]|3[01])$')
);
CREATE INDEX users_birth_month_idx ON users (birth_month) WHERE deleted_at IS NULL;
COMMENT ON TABLE users IS 'کاربران (مشتری و مدیر)';

CREATE TABLE otp_codes (
  id bigint GENERATED ALWAYS AS IDENTITY,
  mobile varchar(11) NOT NULL,
  code_hash varchar(128) NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts smallint NOT NULL DEFAULT 0,
  consumed_at timestamptz,
  request_ip inet,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT otp_codes_pkey PRIMARY KEY (id),
  CONSTRAINT otp_codes_attempts_check CHECK (attempts BETWEEN 0 AND 5)
);
CREATE INDEX otp_codes_mobile_created_idx ON otp_codes (mobile, created_at DESC);
CREATE INDEX otp_codes_ip_created_idx ON otp_codes (request_ip, created_at DESC);
COMMENT ON TABLE otp_codes IS 'کدهای یک‌بارمصرف ورود';

CREATE TABLE sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id bigint NOT NULL,
  token_hash varchar(128) NOT NULL,
  user_agent text,
  ip inet,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CONSTRAINT sessions_pkey PRIMARY KEY (id),
  CONSTRAINT sessions_token_hash_key UNIQUE (token_hash),
  CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
COMMENT ON TABLE sessions IS 'نشست‌های ورود';

CREATE TABLE addresses (
  id bigint GENERATED ALWAYS AS IDENTITY,
  user_id bigint NOT NULL,
  title varchar(30),
  recipient varchar(100) NOT NULL,
  mobile varchar(11) NOT NULL,
  city varchar(50) NOT NULL,
  line text NOT NULL,
  postal_code char(10),
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT addresses_pkey PRIMARY KEY (id),
  CONSTRAINT addresses_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT addresses_mobile_format CHECK (mobile ~ '^09[0-9]{9}$'),
  CONSTRAINT addresses_postal_format CHECK (postal_code IS NULL OR postal_code ~ '^[0-9]{10}$'),
  CONSTRAINT addresses_line_length CHECK (char_length(line) >= 10)
);
CREATE INDEX addresses_user_idx ON addresses (user_id) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX addresses_one_default_uq ON addresses (user_id) WHERE is_default AND deleted_at IS NULL;
COMMENT ON TABLE addresses IS 'نشانی‌های مشتری';

CREATE TABLE categories (
  id varchar(20) NOT NULL,
  label varchar(40) NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0,
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);
COMMENT ON TABLE categories IS 'دسته‌ها';

CREATE TABLE products (
  id bigint GENERATED ALWAYS AS IDENTITY,
  slug varchar(60) NOT NULL,
  sort_index integer NOT NULL DEFAULT 0,
  name varchar(80) NOT NULL,
  title_line_1 varchar(40),
  title_line_2 varchar(40),
  price integer NOT NULL,
  weight_grams integer,
  category_id varchar(20) NOT NULL,
  category_label varchar(120),
  description text,
  spec_weight varchar(30),
  spec_serve_temp varchar(30),
  spec_proof varchar(30),
  ingredient_top varchar(80),
  ingredient_bottom varchar(80),
  allergens varchar(120),
  badge varchar(40),
  daily_capacity integer,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_pkey PRIMARY KEY (id),
  CONSTRAINT products_slug_key UNIQUE (slug),
  CONSTRAINT products_slug_format CHECK (slug ~ '^[a-z0-9-]+$'),
  CONSTRAINT products_price_check CHECK (price >= 0),
  CONSTRAINT products_capacity_check CHECK (daily_capacity IS NULL OR daily_capacity > 0),
  CONSTRAINT products_category_fk FOREIGN KEY (category_id) REFERENCES categories(id)
);
CREATE INDEX products_listing_idx ON products (category_id, sort_index) WHERE active;
CREATE INDEX products_search_idx ON products USING gin (to_tsvector('simple', name || ' ' || coalesce(description, '')));
COMMENT ON TABLE products IS 'محصولات';

CREATE TABLE product_images (
  id bigint GENERATED ALWAYS AS IDENTITY,
  product_id bigint NOT NULL,
  kind image_kind NOT NULL,
  url text NOT NULL,
  CONSTRAINT product_images_pkey PRIMARY KEY (id),
  CONSTRAINT product_images_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT product_images_kind_key UNIQUE (product_id, kind)
);
COMMENT ON TABLE product_images IS 'عکس‌های محصول';

CREATE TABLE delivery_slots (
  id bigint GENERATED ALWAYS AS IDENTITY,
  public_id varchar(16) NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  capacity integer NOT NULL DEFAULT 20,
  reserved integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  CONSTRAINT delivery_slots_pkey PRIMARY KEY (id),
  CONSTRAINT delivery_slots_public_id_key UNIQUE (public_id),
  CONSTRAINT delivery_slots_range_check CHECK (ends_at > starts_at),
  CONSTRAINT delivery_slots_capacity_check CHECK (reserved >= 0 AND reserved <= capacity)
);
CREATE INDEX delivery_slots_starts_idx ON delivery_slots (starts_at) WHERE active;
COMMENT ON TABLE delivery_slots IS 'بازه‌های تحویل';

CREATE TABLE orders (
  id bigint GENERATED ALWAYS AS IDENTITY,
  number varchar(12) NOT NULL DEFAULT 'CH-' || nextval('order_number_seq'),
  user_id bigint NOT NULL,
  status order_status NOT NULL DEFAULT 'awaiting_payment',
  delivery_method delivery_method NOT NULL,
  slot_id bigint NOT NULL,
  recipient varchar(100) NOT NULL,
  recipient_mobile varchar(11) NOT NULL,
  address_id bigint,
  city varchar(50),
  address_line text,
  postal_code char(10),
  note varchar(300),
  subtotal integer NOT NULL,
  shipping_fee integer NOT NULL DEFAULT 0,
  total integer NOT NULL,
  payment_method payment_method,
  paid_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_pkey PRIMARY KEY (id),
  CONSTRAINT orders_number_key UNIQUE (number),
  CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT orders_slot_fk FOREIGN KEY (slot_id) REFERENCES delivery_slots(id),
  CONSTRAINT orders_address_fk FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL,
  CONSTRAINT orders_total_check CHECK (subtotal >= 0 AND shipping_fee >= 0 AND total = subtotal + shipping_fee),
  CONSTRAINT orders_courier_address_check CHECK (delivery_method = 'pickup' OR (city IS NOT NULL AND address_line IS NOT NULL)),
  CONSTRAINT orders_mobile_format CHECK (recipient_mobile ~ '^09[0-9]{9}$')
);
CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON orders (status, created_at DESC);
CREATE INDEX orders_slot_idx ON orders (slot_id);
CREATE INDEX orders_paid_at_idx ON orders (paid_at) WHERE paid_at IS NOT NULL;
COMMENT ON TABLE orders IS 'سفارش‌ها';

CREATE TABLE order_items (
  id bigint GENERATED ALWAYS AS IDENTITY,
  order_id bigint NOT NULL,
  product_id bigint NOT NULL,
  product_name varchar(80) NOT NULL,
  image_url text,
  unit_price integer NOT NULL,
  qty smallint NOT NULL,
  line_total integer NOT NULL,
  CONSTRAINT order_items_pkey PRIMARY KEY (id),
  CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT order_items_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  CONSTRAINT order_items_product_key UNIQUE (order_id, product_id),
  CONSTRAINT order_items_qty_check CHECK (qty BETWEEN 1 AND 50),
  CONSTRAINT order_items_total_check CHECK (unit_price >= 0 AND line_total = unit_price * qty)
);
CREATE INDEX order_items_product_idx ON order_items (product_id);
COMMENT ON TABLE order_items IS 'اقلام سفارش';

CREATE TABLE order_events (
  id bigint GENERATED ALWAYS AS IDENTITY,
  order_id bigint NOT NULL,
  status order_status NOT NULL,
  actor_user_id bigint,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT order_events_pkey PRIMARY KEY (id),
  CONSTRAINT order_events_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT order_events_actor_fk FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX order_events_order_idx ON order_events (order_id, created_at);
COMMENT ON TABLE order_events IS 'تاریخچهٔ وضعیت سفارش';

CREATE TABLE payments (
  id bigint GENERATED ALWAYS AS IDENTITY,
  order_id bigint NOT NULL,
  gateway payment_gateway NOT NULL,
  amount integer NOT NULL,
  authority varchar(64),
  ref_id varchar(64),
  card_pan_masked varchar(20),
  status payment_status NOT NULL DEFAULT 'pending',
  raw_response jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  CONSTRAINT payments_pkey PRIMARY KEY (id),
  CONSTRAINT payments_order_fk FOREIGN KEY (order_id) REFERENCES orders(id),
  CONSTRAINT payments_authority_key UNIQUE (gateway, authority),
  CONSTRAINT payments_amount_check CHECK (amount > 0)
);
CREATE INDEX payments_order_idx ON payments (order_id);
CREATE INDEX payments_status_idx ON payments (status, created_at DESC);
COMMENT ON TABLE payments IS 'پرداخت‌ها';

CREATE TABLE wallet_transactions (
  id bigint GENERATED ALWAYS AS IDENTITY,
  user_id bigint NOT NULL,
  amount integer NOT NULL,
  reason varchar(20) NOT NULL,
  order_id bigint,
  payment_id bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wallet_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT wallet_transactions_user_fk FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT wallet_transactions_order_fk FOREIGN KEY (order_id) REFERENCES orders(id),
  CONSTRAINT wallet_transactions_payment_fk FOREIGN KEY (payment_id) REFERENCES payments(id),
  CONSTRAINT wallet_transactions_amount_check CHECK (amount <> 0),
  CONSTRAINT wallet_transactions_reason_check CHECK (reason IN ('topup', 'purchase', 'refund', 'gift'))
);
CREATE INDEX wallet_transactions_user_idx ON wallet_transactions (user_id, created_at DESC);
COMMENT ON TABLE wallet_transactions IS 'تراکنش‌های کیف پول';

CREATE TABLE push_subscriptions (
  id bigint GENERATED ALWAYS AS IDENTITY,
  user_id bigint,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_sent_at timestamptz,
  CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id),
  CONSTRAINT push_subscriptions_endpoint_key UNIQUE (endpoint),
  CONSTRAINT push_subscriptions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
COMMENT ON TABLE push_subscriptions IS 'اشتراک اعلان (Web Push)';

-- keep updated_at fresh
CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER users_touch BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER products_touch BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER orders_touch BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- seed: categories
INSERT INTO categories (id, label, sort_order) VALUES ('classic', 'کلاسیک', 1), ('chocolate', 'شکلاتی', 2), ('fruit', 'میوه‌ای', 3),('cafe', 'سفارش کافه', 4);

COMMIT;
