-- Chocobar database schema — Oracle Database 19c or later (tested syntax for 19c / 21c / 23ai)
-- Generated from db/oracle_schema.py — edit that file, not this one.
-- Run as the schema owner (e.g. CHOCOBAR) in SQL*Plus / SQLcl / SQL Developer:  @schema_oracle.sql
-- Database character set must be AL32UTF8 (Persian text).

CREATE SEQUENCE order_number_seq START WITH 1000 INCREMENT BY 1 NOCACHE;

CREATE TABLE users (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  mobile VARCHAR2(11 CHAR) NOT NULL,
  first_name VARCHAR2(40 CHAR),
  last_name VARCHAR2(60 CHAR),
  birth_date VARCHAR2(10 CHAR),
  birth_month NUMBER(2) GENERATED ALWAYS AS (TO_NUMBER(SUBSTR(birth_date, 6, 2))) VIRTUAL,
  is_admin NUMBER(1) DEFAULT 0 NOT NULL,
  last_login_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  deleted_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_mobile_key UNIQUE (mobile),
  CONSTRAINT users_mobile_format CHECK (REGEXP_LIKE(mobile, '^09[0-9]{9}$')),
  CONSTRAINT users_birth_date_format CHECK (birth_date IS NULL OR REGEXP_LIKE(birth_date, '^1[34][0-9]{2}/(0[1-9]|1[0-2])/(0[1-9]|[12][0-9]|3[01])$')),
  CONSTRAINT users_is_admin_chk CHECK (is_admin IN (0, 1))
);
CREATE INDEX users_birth_month_idx ON users (birth_month);
COMMENT ON TABLE users IS 'کاربران (مشتری و مدیر)';
COMMENT ON COLUMN users.id IS 'شناسه';
COMMENT ON COLUMN users.mobile IS 'شمارهٔ موبایل به شکل 09xxxxxxxxx — یکتا';
COMMENT ON COLUMN users.first_name IS 'نام (تا پیش از تکمیل پروفایل خالی)';
COMMENT ON COLUMN users.last_name IS 'نام خانوادگی';
COMMENT ON COLUMN users.birth_date IS 'تاریخ تولد شمسی به شکل 1378/06/21';
COMMENT ON COLUMN users.birth_month IS 'ماه تولد شمسی (خودکار) — برای فیلتر «هدیهٔ تولد»';
COMMENT ON COLUMN users.is_admin IS 'دسترسی پنل مدیریت';
COMMENT ON COLUMN users.last_login_at IS 'آخرین ورود';
COMMENT ON COLUMN users.created_at IS 'زمان ثبت‌نام';
COMMENT ON COLUMN users.updated_at IS 'آخرین ویرایش';
COMMENT ON COLUMN users.deleted_at IS 'حذف نرم (حساب بسته‌شده)';

CREATE TABLE otp_codes (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  mobile VARCHAR2(11 CHAR) NOT NULL,
  code_hash VARCHAR2(128 CHAR) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  attempts NUMBER(5) DEFAULT 0 NOT NULL,
  consumed_at TIMESTAMP WITH TIME ZONE,
  request_ip VARCHAR2(45),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT otp_codes_pkey PRIMARY KEY (id),
  CONSTRAINT otp_codes_attempts_check CHECK (attempts BETWEEN 0 AND 5)
);
CREATE INDEX otp_codes_mobile_created_idx ON otp_codes (mobile, created_at DESC);
CREATE INDEX otp_codes_ip_created_idx ON otp_codes (request_ip, created_at DESC);
COMMENT ON TABLE otp_codes IS 'کدهای یک‌بارمصرف ورود';
COMMENT ON COLUMN otp_codes.id IS 'شناسه';
COMMENT ON COLUMN otp_codes.mobile IS 'شماره‌ای که کد برایش فرستاده شد';
COMMENT ON COLUMN otp_codes.code_hash IS 'هش کد (HMAC-SHA256 با کلید سرور)';
COMMENT ON COLUMN otp_codes.expires_at IS 'زمان انقضا (۱۲۰ ثانیه بعد)';
COMMENT ON COLUMN otp_codes.attempts IS 'تعداد تلاش اشتباه؛ با ۵ باطل می‌شود';
COMMENT ON COLUMN otp_codes.consumed_at IS 'زمان استفادهٔ موفق (یک‌بارمصرف)';
COMMENT ON COLUMN otp_codes.request_ip IS 'IP درخواست‌کننده، برای محدودیت درخواست';
COMMENT ON COLUMN otp_codes.created_at IS 'زمان ارسال';

CREATE TABLE sessions (
  id RAW(16) DEFAULT SYS_GUID() NOT NULL,
  user_id NUMBER(19) NOT NULL,
  token_hash VARCHAR2(128 CHAR) NOT NULL,
  user_agent VARCHAR2(500 CHAR),
  ip VARCHAR2(45),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  revoked_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT sessions_pkey PRIMARY KEY (id),
  CONSTRAINT sessions_token_hash_key UNIQUE (token_hash),
  CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
COMMENT ON TABLE sessions IS 'نشست‌های ورود';
COMMENT ON COLUMN sessions.id IS 'شناسه';
COMMENT ON COLUMN sessions.user_id IS 'کاربر';
COMMENT ON COLUMN sessions.token_hash IS 'هش SHA-256 توکن — یکتا';
COMMENT ON COLUMN sessions.user_agent IS 'مرورگر/دستگاه';
COMMENT ON COLUMN sessions.ip IS 'IP ورود';
COMMENT ON COLUMN sessions.created_at IS 'زمان ورود';
COMMENT ON COLUMN sessions.expires_at IS 'انقضا (مثلاً ۳۰ روز)';
COMMENT ON COLUMN sessions.revoked_at IS 'زمان خروج یا ابطال';

CREATE TABLE addresses (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  user_id NUMBER(19) NOT NULL,
  title VARCHAR2(30 CHAR),
  recipient VARCHAR2(100 CHAR) NOT NULL,
  mobile VARCHAR2(11 CHAR) NOT NULL,
  city VARCHAR2(50 CHAR) NOT NULL,
  line VARCHAR2(500 CHAR) NOT NULL,
  postal_code CHAR(10 CHAR),
  is_default NUMBER(1) DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  deleted_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT addresses_pkey PRIMARY KEY (id),
  CONSTRAINT addresses_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT addresses_mobile_format CHECK (REGEXP_LIKE(mobile, '^09[0-9]{9}$')),
  CONSTRAINT addresses_postal_format CHECK (postal_code IS NULL OR REGEXP_LIKE(postal_code, '^[0-9]{10}$')),
  CONSTRAINT addresses_line_length CHECK (LENGTH(line) >= 10),
  CONSTRAINT addresses_is_default_chk CHECK (is_default IN (0, 1))
);
CREATE INDEX addresses_user_idx ON addresses (user_id, deleted_at);
CREATE UNIQUE INDEX addresses_one_default_uq ON addresses (CASE WHEN is_default = 1 AND deleted_at IS NULL THEN user_id END);
COMMENT ON TABLE addresses IS 'نشانی‌های مشتری';
COMMENT ON COLUMN addresses.id IS 'شناسه';
COMMENT ON COLUMN addresses.user_id IS 'صاحب نشانی';
COMMENT ON COLUMN addresses.title IS 'عنوان (خانه، محل کار)';
COMMENT ON COLUMN addresses.recipient IS 'نام گیرنده';
COMMENT ON COLUMN addresses.mobile IS 'موبایل گیرنده';
COMMENT ON COLUMN addresses.city IS 'شهر';
COMMENT ON COLUMN addresses.line IS 'نشانی کامل با پلاک و واحد';
COMMENT ON COLUMN addresses.postal_code IS 'کد پستی ۱۰ رقمی';
COMMENT ON COLUMN addresses.is_default IS 'نشانی پیش‌فرض';
COMMENT ON COLUMN addresses.created_at IS 'زمان ثبت';
COMMENT ON COLUMN addresses.deleted_at IS 'حذف نرم';

CREATE TABLE categories (
  id VARCHAR2(20 CHAR) NOT NULL,
  label VARCHAR2(40 CHAR) NOT NULL,
  sort_order NUMBER(5) DEFAULT 0 NOT NULL,
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);
COMMENT ON TABLE categories IS 'دسته‌ها';
COMMENT ON COLUMN categories.id IS 'کلید دسته: classic, chocolate, fruit';
COMMENT ON COLUMN categories.label IS 'نام فارسی';
COMMENT ON COLUMN categories.sort_order IS 'ترتیب نمایش';

CREATE TABLE products (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  slug VARCHAR2(60 CHAR) NOT NULL,
  sort_index NUMBER(10) DEFAULT 0 NOT NULL,
  name VARCHAR2(80 CHAR) NOT NULL,
  title_line_1 VARCHAR2(40 CHAR),
  title_line_2 VARCHAR2(40 CHAR),
  price NUMBER(10) NOT NULL,
  weight_grams NUMBER(10),
  category_id VARCHAR2(20 CHAR) NOT NULL,
  category_label VARCHAR2(120 CHAR),
  description VARCHAR2(2000 CHAR),
  spec_weight VARCHAR2(30 CHAR),
  spec_serve_temp VARCHAR2(30 CHAR),
  spec_proof VARCHAR2(30 CHAR),
  ingredient_top VARCHAR2(80 CHAR),
  ingredient_bottom VARCHAR2(80 CHAR),
  allergens VARCHAR2(120 CHAR),
  badge VARCHAR2(40 CHAR),
  daily_capacity NUMBER(10),
  active NUMBER(1) DEFAULT 1 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT products_pkey PRIMARY KEY (id),
  CONSTRAINT products_slug_key UNIQUE (slug),
  CONSTRAINT products_slug_format CHECK (REGEXP_LIKE(slug, '^[a-z0-9-]+$')),
  CONSTRAINT products_price_check CHECK (price >= 0),
  CONSTRAINT products_capacity_check CHECK (daily_capacity IS NULL OR daily_capacity > 0),
  CONSTRAINT products_category_fk FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT products_active_chk CHECK (active IN (0, 1))
);
CREATE INDEX products_listing_idx ON products (category_id, active, sort_index);
COMMENT ON TABLE products IS 'محصولات';
COMMENT ON COLUMN products.id IS 'شناسه';
COMMENT ON COLUMN products.slug IS 'نامک انگلیسی در آدرس صفحه، مثل chocolate-babka — یکتا';
COMMENT ON COLUMN products.sort_index IS 'ترتیب نمایش (۰۱، ۰۲، …)';
COMMENT ON COLUMN products.name IS 'نام کامل';
COMMENT ON COLUMN products.title_line_1 IS 'خط اول تیتر صفحهٔ محصول';
COMMENT ON COLUMN products.title_line_2 IS 'خط دوم تیتر';
COMMENT ON COLUMN products.price IS 'قیمت یک عدد / یک اسلایس به تومان (قیمت پایه برای قانون ۴=۳)';
COMMENT ON COLUMN products.weight_grams IS 'وزن به گرم';
COMMENT ON COLUMN products.category_id IS 'دسته';
COMMENT ON COLUMN products.category_label IS 'برچسب کالکشن روی صفحهٔ محصول';
COMMENT ON COLUMN products.description IS 'توضیح';
COMMENT ON COLUMN products.spec_weight IS 'شناسنامهٔ پخت: وزن';
COMMENT ON COLUMN products.spec_serve_temp IS 'شناسنامهٔ پخت: دمای سرو';
COMMENT ON COLUMN products.spec_proof IS 'شناسنامهٔ پخت: زمان تخمیر';
COMMENT ON COLUMN products.ingredient_top IS 'برچسب بالای تصویر';
COMMENT ON COLUMN products.ingredient_bottom IS 'برچسب پایین تصویر';
COMMENT ON COLUMN products.allergens IS 'حساسیت‌زاها';
COMMENT ON COLUMN products.badge IS 'نشان ویژه، مثل «امضای چوکوبار»';
COMMENT ON COLUMN products.daily_capacity IS 'حداکثر تعداد پخت در روز (خالی = نامحدود)';
COMMENT ON COLUMN products.active IS 'نمایش در فروشگاه';
COMMENT ON COLUMN products.created_at IS 'زمان ثبت';
COMMENT ON COLUMN products.updated_at IS 'آخرین ویرایش';

CREATE TABLE product_images (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  product_id NUMBER(19) NOT NULL,
  kind VARCHAR2(8) NOT NULL,
  url VARCHAR2(1000 CHAR) NOT NULL,
  CONSTRAINT prod_img_pkey PRIMARY KEY (id),
  CONSTRAINT prod_img_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT prod_img_kind_key UNIQUE (product_id, kind),
  CONSTRAINT prod_img_kind_chk CHECK (kind IN ('portrait', 'floating', 'thumb'))
);
COMMENT ON TABLE product_images IS 'عکس‌های محصول';
COMMENT ON COLUMN product_images.id IS 'شناسه';
COMMENT ON COLUMN product_images.product_id IS 'محصول';
COMMENT ON COLUMN product_images.kind IS 'نوع عکس';
COMMENT ON COLUMN product_images.url IS 'آدرس فایل روی CDN';

CREATE TABLE product_variants (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  product_id NUMBER(19) NOT NULL,
  code VARCHAR2(20 CHAR) NOT NULL,
  label VARCHAR2(40 CHAR) NOT NULL,
  detail VARCHAR2(60 CHAR),
  price NUMBER(10) NOT NULL,
  weight_grams NUMBER(10),
  is_single_unit NUMBER(1) DEFAULT 1 NOT NULL,
  is_default NUMBER(1) DEFAULT 0 NOT NULL,
  image_url VARCHAR2(1000 CHAR),
  sort_order NUMBER(5) DEFAULT 0 NOT NULL,
  active NUMBER(1) DEFAULT 1 NOT NULL,
  CONSTRAINT prod_var_pkey PRIMARY KEY (id),
  CONSTRAINT prod_var_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT prod_var_code_key UNIQUE (product_id, code),
  CONSTRAINT prod_var_code_format CHECK (REGEXP_LIKE(code, '^[a-z0-9_]+$')),
  CONSTRAINT prod_var_price_check CHECK (price >= 0),
  CONSTRAINT prod_var_is_single_unit_chk CHECK (is_single_unit IN (0, 1)),
  CONSTRAINT prod_var_is_default_chk CHECK (is_default IN (0, 1)),
  CONSTRAINT prod_var_active_chk CHECK (active IN (0, 1))
);
COMMENT ON TABLE product_variants IS 'اندازه‌های فروش محصول';
COMMENT ON COLUMN product_variants.id IS 'شناسه';
COMMENT ON COLUMN product_variants.product_id IS 'محصول';
COMMENT ON COLUMN product_variants.code IS 'کلید اندازه: slice, whole';
COMMENT ON COLUMN product_variants.label IS 'نام فارسی، مثل «یک اسلایس»';
COMMENT ON COLUMN product_variants.detail IS 'توضیح کوتاه، مثل «۳۰ سانتی • برای جمع»';
COMMENT ON COLUMN product_variants.price IS 'قیمت همین اندازه به تومان';
COMMENT ON COLUMN product_variants.weight_grams IS 'وزن';
COMMENT ON COLUMN product_variants.is_single_unit IS '۱ = تک/اسلایس (مشمول ۴=۳)، ۰ = گردی کامل (مشمول نیست)';
COMMENT ON COLUMN product_variants.is_default IS 'اندازهٔ پیش‌فرض دکمهٔ افزودن سریع';
COMMENT ON COLUMN product_variants.image_url IS 'عکس کوچک این اندازه';
COMMENT ON COLUMN product_variants.sort_order IS 'ترتیب نمایش';
COMMENT ON COLUMN product_variants.active IS 'قابل فروش';

CREATE TABLE pricing_rules (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  code VARCHAR2(30 CHAR) NOT NULL,
  title VARCHAR2(80 CHAR) NOT NULL,
  buy_qty NUMBER(5) NOT NULL,
  pay_qty NUMBER(5) NOT NULL,
  product_id NUMBER(19),
  category_id VARCHAR2(20 CHAR),
  single_unit_only NUMBER(1) DEFAULT 1 NOT NULL,
  priority NUMBER(5) DEFAULT 0 NOT NULL,
  starts_at TIMESTAMP WITH TIME ZONE,
  ends_at TIMESTAMP WITH TIME ZONE,
  active NUMBER(1) DEFAULT 1 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT price_rule_pkey PRIMARY KEY (id),
  CONSTRAINT price_rule_code_key UNIQUE (code),
  CONSTRAINT price_rule_qty_check CHECK (pay_qty >= 1 AND pay_qty < buy_qty),
  CONSTRAINT price_rule_range_check CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at),
  CONSTRAINT price_rule_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT price_rule_category_fk FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT price_rule_single_only_chk CHECK (single_unit_only IN (0, 1)),
  CONSTRAINT price_rule_active_chk CHECK (active IN (0, 1))
);
CREATE INDEX price_rule_active_idx ON pricing_rules (active, priority);
CREATE INDEX price_rule_product_id_fkx ON pricing_rules (product_id);
CREATE INDEX price_rule_category_id_fkx ON pricing_rules (category_id);
COMMENT ON TABLE pricing_rules IS 'قوانین قیمت‌گذاری (۴ بخر، ۳ حساب کن)';
COMMENT ON COLUMN pricing_rules.id IS 'شناسه';
COMMENT ON COLUMN pricing_rules.code IS 'کلید قانون، مثل FOUR_FOR_THREE — یکتا';
COMMENT ON COLUMN pricing_rules.title IS 'متن نمایشی، مثل «۴ تا بخر، پول ۳ تا رو بده»';
COMMENT ON COLUMN pricing_rules.buy_qty IS 'تعداد در هر دسته (۴)';
COMMENT ON COLUMN pricing_rules.pay_qty IS 'تعداد حساب‌شده در هر دسته (۳)';
COMMENT ON COLUMN pricing_rules.product_id IS 'فقط برای این محصول (خالی = همه)';
COMMENT ON COLUMN pricing_rules.category_id IS 'فقط برای این دسته (خالی = همه)';
COMMENT ON COLUMN pricing_rules.single_unit_only IS '۱ = فقط روی تک/اسلایس، نه گردی کامل';
COMMENT ON COLUMN pricing_rules.priority IS 'اگر چند قانون صدق کند، بالاترین اولویت اعمال می‌شود';
COMMENT ON COLUMN pricing_rules.starts_at IS 'شروع اعتبار (خالی = از همیشه)';
COMMENT ON COLUMN pricing_rules.ends_at IS 'پایان اعتبار (خالی = تا همیشه)';
COMMENT ON COLUMN pricing_rules.active IS 'فعال';
COMMENT ON COLUMN pricing_rules.created_at IS 'زمان ثبت';

CREATE TABLE delivery_slots (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  public_id VARCHAR2(16 CHAR) NOT NULL,
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ends_at TIMESTAMP WITH TIME ZONE NOT NULL,
  capacity NUMBER(10) DEFAULT 20 NOT NULL,
  reserved NUMBER(10) DEFAULT 0 NOT NULL,
  active NUMBER(1) DEFAULT 1 NOT NULL,
  CONSTRAINT delivery_slots_pkey PRIMARY KEY (id),
  CONSTRAINT delivery_slots_public_id_key UNIQUE (public_id),
  CONSTRAINT delivery_slots_range_check CHECK (ends_at > starts_at),
  CONSTRAINT delivery_slots_capacity_check CHECK (reserved >= 0 AND reserved <= capacity),
  CONSTRAINT delivery_slots_active_chk CHECK (active IN (0, 1))
);
CREATE INDEX delivery_slots_starts_idx ON delivery_slots (starts_at, active);
COMMENT ON TABLE delivery_slots IS 'بازه‌های تحویل';
COMMENT ON COLUMN delivery_slots.id IS 'شناسه';
COMMENT ON COLUMN delivery_slots.public_id IS 'شناسهٔ API، مثل 2026-11-25T10 — یکتا';
COMMENT ON COLUMN delivery_slots.starts_at IS 'شروع';
COMMENT ON COLUMN delivery_slots.ends_at IS 'پایان';
COMMENT ON COLUMN delivery_slots.capacity IS 'حداکثر سفارش در این بازه';
COMMENT ON COLUMN delivery_slots.reserved IS 'سفارش‌های ثبت‌شده';
COMMENT ON COLUMN delivery_slots.active IS 'قابل انتخاب';

CREATE TABLE orders (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  order_number VARCHAR2(12 CHAR) DEFAULT 'CH-' || TO_CHAR(order_number_seq.NEXTVAL) NOT NULL,
  user_id NUMBER(19) NOT NULL,
  status VARCHAR2(16) DEFAULT 'awaiting_payment' NOT NULL,
  delivery_method VARCHAR2(7) NOT NULL,
  slot_id NUMBER(19) NOT NULL,
  recipient VARCHAR2(100 CHAR) NOT NULL,
  recipient_mobile VARCHAR2(11 CHAR) NOT NULL,
  address_id NUMBER(19),
  city VARCHAR2(50 CHAR),
  address_line VARCHAR2(500 CHAR),
  postal_code CHAR(10 CHAR),
  note VARCHAR2(300 CHAR),
  subtotal NUMBER(10) NOT NULL,
  discount_total NUMBER(10) DEFAULT 0 NOT NULL,
  shipping_fee NUMBER(10) DEFAULT 0 NOT NULL,
  total NUMBER(10) NOT NULL,
  payment_method VARCHAR2(7),
  paid_at TIMESTAMP WITH TIME ZONE,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT orders_pkey PRIMARY KEY (id),
  CONSTRAINT orders_order_number_key UNIQUE (order_number),
  CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT orders_slot_fk FOREIGN KEY (slot_id) REFERENCES delivery_slots(id),
  CONSTRAINT orders_address_fk FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL,
  CONSTRAINT orders_total_check CHECK (subtotal >= 0 AND shipping_fee >= 0 AND discount_total BETWEEN 0 AND subtotal AND total = subtotal - discount_total + shipping_fee),
  CONSTRAINT orders_courier_address_check CHECK (delivery_method = 'pickup' OR (city IS NOT NULL AND address_line IS NOT NULL)),
  CONSTRAINT orders_mobile_format CHECK (REGEXP_LIKE(recipient_mobile, '^09[0-9]{9}$')),
  CONSTRAINT orders_status_chk CHECK (status IN ('awaiting_payment', 'paid', 'baking', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')),
  CONSTRAINT orders_delivery_method_chk CHECK (delivery_method IN ('courier', 'pickup')),
  CONSTRAINT orders_payment_method_chk CHECK (payment_method IN ('online', 'snappay', 'wallet'))
);
CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON orders (status, created_at DESC);
CREATE INDEX orders_slot_idx ON orders (slot_id);
CREATE INDEX orders_paid_at_idx ON orders (paid_at);
CREATE INDEX orders_address_id_fkx ON orders (address_id);
COMMENT ON TABLE orders IS 'سفارش‌ها';
COMMENT ON COLUMN orders.id IS 'شناسه';
COMMENT ON COLUMN orders.order_number IS 'شمارهٔ نمایشی، مثل CH-9730 — یکتا';
COMMENT ON COLUMN orders.user_id IS 'مشتری';
COMMENT ON COLUMN orders.status IS 'وضعیت فعلی';
COMMENT ON COLUMN orders.delivery_method IS 'پیک یا حضوری';
COMMENT ON COLUMN orders.slot_id IS 'بازهٔ تحویل';
COMMENT ON COLUMN orders.recipient IS 'نام گیرنده';
COMMENT ON COLUMN orders.recipient_mobile IS 'موبایل گیرنده';
COMMENT ON COLUMN orders.address_id IS 'نشانی انتخاب‌شده (اختیاری، فقط برای ارجاع)';
COMMENT ON COLUMN orders.city IS 'شهر — کپی نشانی (برای پیک الزامی)';
COMMENT ON COLUMN orders.address_line IS 'نشانی کامل — کپی';
COMMENT ON COLUMN orders.postal_code IS 'کد پستی — کپی';
COMMENT ON COLUMN orders.note IS 'یادداشت مشتری';
COMMENT ON COLUMN orders.subtotal IS 'جمع اقلام قبل از تخفیف = Σ unit_price × qty';
COMMENT ON COLUMN orders.discount_total IS 'جمع تخفیف «۴=۳» همهٔ اقلام';
COMMENT ON COLUMN orders.shipping_fee IS 'هزینهٔ ارسال (حضوری = ۰)';
COMMENT ON COLUMN orders.total IS 'مبلغ قابل پرداخت = subtotal − discount_total + shipping_fee';
COMMENT ON COLUMN orders.payment_method IS 'روش پرداخت انتخابی';
COMMENT ON COLUMN orders.paid_at IS 'زمان تأیید پرداخت';
COMMENT ON COLUMN orders.cancelled_at IS 'زمان لغو';
COMMENT ON COLUMN orders.created_at IS 'زمان ثبت';
COMMENT ON COLUMN orders.updated_at IS 'آخرین تغییر';

CREATE TABLE order_items (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  order_id NUMBER(19) NOT NULL,
  product_id NUMBER(19) NOT NULL,
  variant_id NUMBER(19),
  product_name VARCHAR2(80 CHAR) NOT NULL,
  variant_label VARCHAR2(40 CHAR),
  image_url VARCHAR2(1000 CHAR),
  unit_price NUMBER(10) NOT NULL,
  qty NUMBER(5) NOT NULL,
  free_qty NUMBER(5) DEFAULT 0 NOT NULL,
  discount NUMBER(10) DEFAULT 0 NOT NULL,
  pricing_rule_id NUMBER(19),
  line_total NUMBER(10) NOT NULL,
  CONSTRAINT order_items_pkey PRIMARY KEY (id),
  CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT order_items_product_fk FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT order_items_product_key UNIQUE (order_id, product_id, variant_id),
  CONSTRAINT order_items_variant_fk FOREIGN KEY (variant_id) REFERENCES product_variants(id),
  CONSTRAINT order_items_rule_fk FOREIGN KEY (pricing_rule_id) REFERENCES pricing_rules(id),
  CONSTRAINT order_items_free_check CHECK (free_qty >= 0 AND free_qty < qty AND discount = unit_price * free_qty),
  CONSTRAINT order_items_qty_check CHECK (qty BETWEEN 1 AND 50),
  CONSTRAINT order_items_total_check CHECK (unit_price >= 0 AND line_total = unit_price * qty - discount)
);
CREATE INDEX order_items_product_idx ON order_items (product_id);
CREATE INDEX order_items_variant_id_fkx ON order_items (variant_id);
CREATE INDEX order_items_rule_id_fkx ON order_items (pricing_rule_id);
COMMENT ON TABLE order_items IS 'اقلام سفارش';
COMMENT ON COLUMN order_items.id IS 'شناسه';
COMMENT ON COLUMN order_items.order_id IS 'سفارش';
COMMENT ON COLUMN order_items.product_id IS 'محصول';
COMMENT ON COLUMN order_items.variant_id IS 'اندازهٔ خریده‌شده (خالی = محصول تکی بدون اندازه)';
COMMENT ON COLUMN order_items.product_name IS 'نام محصول هنگام خرید';
COMMENT ON COLUMN order_items.variant_label IS 'نام اندازه هنگام خرید، مثل «یک اسلایس»';
COMMENT ON COLUMN order_items.image_url IS 'عکس کوچک هنگام خرید';
COMMENT ON COLUMN order_items.unit_price IS 'قیمت واحد هنگام خرید (تومان)';
COMMENT ON COLUMN order_items.qty IS 'تعداد (۱ تا ۵۰)';
COMMENT ON COLUMN order_items.free_qty IS 'تعداد رایگان طبق قانون: floor(qty / buy_qty) × (buy_qty − pay_qty)';
COMMENT ON COLUMN order_items.discount IS 'تخفیف این قلم = unit_price × free_qty';
COMMENT ON COLUMN order_items.pricing_rule_id IS 'قانونی که اعمال شد (برای گزارش)';
COMMENT ON COLUMN order_items.line_total IS 'unit_price × qty − discount';

CREATE TABLE order_events (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  order_id NUMBER(19) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  actor_user_id NUMBER(19),
  note VARCHAR2(1000 CHAR),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT order_events_pkey PRIMARY KEY (id),
  CONSTRAINT order_events_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT order_events_actor_fk FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT order_events_status_chk CHECK (status IN ('awaiting_payment', 'paid', 'baking', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'))
);
CREATE INDEX order_events_order_idx ON order_events (order_id, created_at);
CREATE INDEX order_events_actor_uid_fkx ON order_events (actor_user_id);
COMMENT ON TABLE order_events IS 'تاریخچهٔ وضعیت سفارش';
COMMENT ON COLUMN order_events.id IS 'شناسه';
COMMENT ON COLUMN order_events.order_id IS 'سفارش';
COMMENT ON COLUMN order_events.status IS 'وضعیت جدید';
COMMENT ON COLUMN order_events.actor_user_id IS 'چه کسی تغییر داد (خالی = سیستم یا درگاه)';
COMMENT ON COLUMN order_events.note IS 'یادداشت داخلی';
COMMENT ON COLUMN order_events.created_at IS 'زمان';

CREATE TABLE payments (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  order_id NUMBER(19) NOT NULL,
  gateway VARCHAR2(8) NOT NULL,
  amount NUMBER(10) NOT NULL,
  authority VARCHAR2(64 CHAR),
  ref_id VARCHAR2(64 CHAR),
  card_pan_masked VARCHAR2(20 CHAR),
  status VARCHAR2(8) DEFAULT 'pending' NOT NULL,
  raw_response CLOB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  verified_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT payments_pkey PRIMARY KEY (id),
  CONSTRAINT payments_order_fk FOREIGN KEY (order_id) REFERENCES orders(id),
  CONSTRAINT payments_amount_check CHECK (amount > 0),
  CONSTRAINT payments_gateway_chk CHECK (gateway IN ('zarinpal', 'snappay', 'wallet')),
  CONSTRAINT payments_status_chk CHECK (status IN ('pending', 'verified', 'failed', 'refunded')),
  CONSTRAINT payments_raw_response_chk CHECK (raw_response IS JSON)
);
CREATE INDEX payments_order_idx ON payments (order_id);
CREATE INDEX payments_status_idx ON payments (status, created_at DESC);
CREATE UNIQUE INDEX payments_authority_uq ON payments (CASE WHEN authority IS NOT NULL THEN gateway END, authority);
COMMENT ON TABLE payments IS 'پرداخت‌ها';
COMMENT ON COLUMN payments.id IS 'شناسه';
COMMENT ON COLUMN payments.order_id IS 'سفارش';
COMMENT ON COLUMN payments.gateway IS 'درگاه';
COMMENT ON COLUMN payments.amount IS 'مبلغ (تومان) — باید با orders.total برابر باشد';
COMMENT ON COLUMN payments.authority IS 'شناسهٔ تراکنش نزد درگاه (Authority)';
COMMENT ON COLUMN payments.ref_id IS 'کد پیگیری پس از تأیید';
COMMENT ON COLUMN payments.card_pan_masked IS 'شمارهٔ کارت ماسک‌شده، مثل 6037-99**-****-1234';
COMMENT ON COLUMN payments.status IS 'وضعیت';
COMMENT ON COLUMN payments.raw_response IS 'پاسخ خام verify درگاه';
COMMENT ON COLUMN payments.created_at IS 'زمان شروع';
COMMENT ON COLUMN payments.verified_at IS 'زمان تأیید';

CREATE TABLE wallet_transactions (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  user_id NUMBER(19) NOT NULL,
  amount NUMBER(10) NOT NULL,
  reason VARCHAR2(20 CHAR) NOT NULL,
  order_id NUMBER(19),
  payment_id NUMBER(19),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  CONSTRAINT wallet_tx_pkey PRIMARY KEY (id),
  CONSTRAINT wallet_tx_user_fk FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT wallet_tx_order_fk FOREIGN KEY (order_id) REFERENCES orders(id),
  CONSTRAINT wallet_tx_payment_fk FOREIGN KEY (payment_id) REFERENCES payments(id),
  CONSTRAINT wallet_tx_amount_check CHECK (amount <> 0),
  CONSTRAINT wallet_tx_reason_check CHECK (reason IN ('topup', 'purchase', 'refund', 'gift'))
);
CREATE INDEX wallet_tx_user_idx ON wallet_transactions (user_id, created_at DESC);
CREATE INDEX wallet_tx_order_id_fkx ON wallet_transactions (order_id);
CREATE INDEX wallet_tx_payment_id_fkx ON wallet_transactions (payment_id);
COMMENT ON TABLE wallet_transactions IS 'تراکنش‌های کیف پول';
COMMENT ON COLUMN wallet_transactions.id IS 'شناسه';
COMMENT ON COLUMN wallet_transactions.user_id IS 'صاحب کیف پول';
COMMENT ON COLUMN wallet_transactions.amount IS 'مبلغ؛ مثبت = واریز، منفی = برداشت';
COMMENT ON COLUMN wallet_transactions.reason IS 'topup, purchase, refund, gift';
COMMENT ON COLUMN wallet_transactions.order_id IS 'سفارش مرتبط';
COMMENT ON COLUMN wallet_transactions.payment_id IS 'پرداخت شارژ';
COMMENT ON COLUMN wallet_transactions.created_at IS 'زمان';

CREATE TABLE push_subscriptions (
  id NUMBER(19) GENERATED ALWAYS AS IDENTITY,
  user_id NUMBER(19),
  endpoint VARCHAR2(1000 CHAR) NOT NULL,
  p256dh VARCHAR2(200 CHAR) NOT NULL,
  auth VARCHAR2(100 CHAR) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT SYSTIMESTAMP NOT NULL,
  last_sent_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT push_subs_pkey PRIMARY KEY (id),
  CONSTRAINT push_subs_endpoint_key UNIQUE (endpoint),
  CONSTRAINT push_subs_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX push_subs_user_id_fkx ON push_subscriptions (user_id);
COMMENT ON TABLE push_subscriptions IS 'اشتراک اعلان (Web Push)';
COMMENT ON COLUMN push_subscriptions.id IS 'شناسه';
COMMENT ON COLUMN push_subscriptions.user_id IS 'کاربر (اگر وارد شده باشد)';
COMMENT ON COLUMN push_subscriptions.endpoint IS 'آدرس سرویس push مرورگر — یکتا';
COMMENT ON COLUMN push_subscriptions.p256dh IS 'کلید عمومی مرورگر';
COMMENT ON COLUMN push_subscriptions.auth IS 'کلید auth مرورگر';
COMMENT ON COLUMN push_subscriptions.created_at IS 'زمان فعال‌سازی';
COMMENT ON COLUMN push_subscriptions.last_sent_at IS 'آخرین اعلان';

-- keep updated_at fresh
CREATE OR REPLACE TRIGGER users_touch_trg
  BEFORE UPDATE ON users FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

CREATE OR REPLACE TRIGGER products_touch_trg
  BEFORE UPDATE ON products FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

CREATE OR REPLACE TRIGGER orders_touch_trg
  BEFORE UPDATE ON orders FOR EACH ROW
BEGIN
  :NEW.updated_at := SYSTIMESTAMP;
END;
/

-- seed: categories
INSERT INTO categories (id, label, sort_order) VALUES ('classic', 'کلاسیک', 1);
INSERT INTO categories (id, label, sort_order) VALUES ('chocolate', 'شکلاتی', 2);
INSERT INTO categories (id, label, sort_order) VALUES ('fruit', 'میوه‌ای', 3);

-- seed: «۴ تا بخر، پول ۳ تا رو بده» on every single piece / slice
INSERT INTO pricing_rules (code, title, buy_qty, pay_qty, single_unit_only, priority) VALUES ('FOUR_FOR_THREE', '۴ تا بخر، پول ۳ تا رو بده', 4, 3, 1, 10);
COMMIT;

-- optional: Persian full-text search on products (needs Oracle Text / CTXSYS)
-- CREATE INDEX products_search_ctx ON products (name) INDEXTYPE IS CTXSYS.CONTEXT PARAMETERS ('SYNC (ON COMMIT)');
