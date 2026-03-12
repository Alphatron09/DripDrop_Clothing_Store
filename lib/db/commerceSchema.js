import { query } from '@/lib/db'
import { STOREFRONT_CATEGORIES } from '@/lib/constants/storefront'

const hasDb = () => Boolean(process.env.DATABASE_URL)

let readyPromise = null
const categorySqlList = STOREFRONT_CATEGORIES.map((category) => `'${category.slug}'`).join(', ')

export async function ensureCommerceSchema() {
  if (!hasDb()) return

  if (!readyPromise) {
    readyPromise = (async () => {
      await query(
        `CREATE TABLE IF NOT EXISTS addresses (
          id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id      UUID REFERENCES users(id) ON DELETE SET NULL,
          name         TEXT NOT NULL DEFAULT '',
          phone        TEXT,
          address_line TEXT NOT NULL DEFAULT '',
          city         TEXT NOT NULL DEFAULT '',
          state        TEXT NOT NULL DEFAULT '',
          postal_code  TEXT NOT NULL DEFAULT '',
          country      TEXT NOT NULL DEFAULT 'India',
          created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )

      await query('ALTER TABLE products ADD COLUMN IF NOT EXISTS brand_name TEXT')
      await query('ALTER TABLE products ADD COLUMN IF NOT EXISTS original_price INTEGER')
      await query('ALTER TABLE products ADD COLUMN IF NOT EXISTS fabric_care TEXT')
      await query('ALTER TABLE products ADD COLUMN IF NOT EXISTS free_shipping BOOLEAN NOT NULL DEFAULT false')
      await query('ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 0')

      await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_mode TEXT')
      await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS address_id UUID REFERENCES addresses(id) ON DELETE SET NULL')

      await query('ALTER TABLE product_variants DROP CONSTRAINT IF EXISTS product_variants_size_check')
      await query('ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check')
      await query('ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_status_check')
      await query("ALTER TABLE orders ALTER COLUMN order_status SET DEFAULT 'pending'")
      await query(
        `UPDATE products
         SET category = CASE
           WHEN LOWER(COALESCE(category, '')) IN (${categorySqlList}) THEN LOWER(category)
           WHEN LOWER(COALESCE(category, '')) = 'streetwear' THEN 'men'
           ELSE 'men'
         END`
      )

      await query(
        `DO $$
         BEGIN
           IF NOT EXISTS (
             SELECT 1
             FROM pg_constraint
             WHERE conname = 'orders_order_status_check'
           ) THEN
             BEGIN
               ALTER TABLE orders
               ADD CONSTRAINT orders_order_status_check
               CHECK (order_status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled'));
             EXCEPTION
               WHEN duplicate_object THEN NULL;
             END;
           END IF;
         END $$;`
      )

      await query(
        `DO $$
         BEGIN
           IF NOT EXISTS (
             SELECT 1
             FROM pg_constraint
             WHERE conname = 'products_category_check'
           ) THEN
             BEGIN
               ALTER TABLE products
               ADD CONSTRAINT products_category_check
               CHECK (category IN (${categorySqlList}));
             EXCEPTION
               WHEN duplicate_object THEN NULL;
             END;
           END IF;
         END $$;`
      )

      await query(
        `UPDATE products p
         SET
           brand_name = COALESCE(NULLIF(p.brand_name, ''), (
             SELECT name
             FROM brands
             WHERE id = p.brand_id
             LIMIT 1
           ), ''),
           original_price = COALESCE(p.original_price, p.compare_price),
           fabric_care = COALESCE(
             NULLIF(p.fabric_care, ''),
             NULLIF(CONCAT_WS(E'\n', NULLIF(p.fabric, ''), NULLIF(p.care, '')), ''),
             ''
           )
         WHERE p.brand_name IS NULL
            OR p.original_price IS NULL
            OR p.fabric_care IS NULL`
      )

      await query(
        `UPDATE products p
         SET stock_quantity = COALESCE(v.total_stock, p.stock_quantity, 0)
         FROM (
           SELECT product_id, SUM(stock)::int AS total_stock
           FROM product_variants
           GROUP BY product_id
         ) v
         WHERE v.product_id = p.id`
      )

      await query(
        `UPDATE products
         SET stock_quantity = COALESCE(stock_quantity, 0),
             brand_name = COALESCE(brand_name, ''),
             fabric_care = COALESCE(fabric_care, ''),
             original_price = COALESCE(original_price, compare_price)`
      )

      await query(
        `UPDATE orders
         SET
           payment_mode = COALESCE(NULLIF(payment_mode, ''), NULLIF(payment_method, ''), 'razorpay'),
           order_status = CASE
             WHEN COALESCE(order_status, status, '') IN ('packed', 'confirmed') THEN 'processing'
             WHEN COALESCE(order_status, status, '') = '' THEN 'pending'
             ELSE COALESCE(order_status, status)
           END,
           status = CASE
             WHEN COALESCE(status, order_status, '') IN ('packed', 'confirmed') THEN 'processing'
             WHEN COALESCE(status, order_status, '') = '' THEN 'pending'
             ELSE COALESCE(order_status, status)
           END`
      )

      // New feature tables
      await query(
        `CREATE TABLE IF NOT EXISTS stock_notifications (
          id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email        TEXT NOT NULL,
          product_id   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          variant_size TEXT,
          notified     BOOLEAN NOT NULL DEFAULT false,
          created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(email, product_id, variant_size)
        )`
      )

      await query(
        `CREATE TABLE IF NOT EXISTS reviews (
          id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
          order_id      UUID REFERENCES orders(id) ON DELETE SET NULL,
          rating        INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
          title         TEXT,
          body          TEXT,
          reviewer_name TEXT,
          is_verified   BOOLEAN NOT NULL DEFAULT false,
          is_approved   BOOLEAN NOT NULL DEFAULT true,
          created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )

      await query(`CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id)`)

      await query(
        `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
          id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email         TEXT UNIQUE NOT NULL,
          is_active     BOOLEAN NOT NULL DEFAULT true,
          subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )

      // COD and loyalty columns
      await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS cod_prepay_amount INTEGER DEFAULT 0')
      await query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS loyalty_points_used INTEGER DEFAULT 0')

      // Coupons table
      await query(
        `CREATE TABLE IF NOT EXISTS coupons (
          id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          code            TEXT UNIQUE NOT NULL,
          type            TEXT NOT NULL DEFAULT 'percent' CHECK (type IN ('percent', 'fixed')),
          value           NUMERIC NOT NULL DEFAULT 0,
          min_order_amount NUMERIC DEFAULT 0,
          max_uses        INTEGER DEFAULT NULL,
          current_uses    INTEGER NOT NULL DEFAULT 0,
          is_active       BOOLEAN NOT NULL DEFAULT true,
          expires_at      TIMESTAMPTZ DEFAULT NULL,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )

      // Loyalty points table
      await query(
        `CREATE TABLE IF NOT EXISTS loyalty_points (
          id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          points      INTEGER NOT NULL,
          type        TEXT NOT NULL CHECK (type IN ('earned', 'redeemed', 'adjusted')),
          description TEXT,
          order_id    UUID REFERENCES orders(id) ON DELETE SET NULL,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )
      await query(`CREATE INDEX IF NOT EXISTS idx_loyalty_user ON loyalty_points(user_id)`)

      // Password reset tokens
      await query(
        `CREATE TABLE IF NOT EXISTS password_reset_tokens (
          id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token      TEXT UNIQUE NOT NULL,
          expires_at TIMESTAMPTZ NOT NULL,
          used       BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )

      // Return requests
      await query(
        `CREATE TABLE IF NOT EXISTS return_requests (
          id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
          guest_email TEXT,
          items       JSONB,
          reason      TEXT NOT NULL,
          status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','completed')),
          admin_notes TEXT,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`
      )
      await query('CREATE INDEX IF NOT EXISTS idx_return_requests_order ON return_requests(order_id)')
    })().catch((error) => {
      readyPromise = null
      throw error
    })
  }

  return readyPromise
}
