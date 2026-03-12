import pool, { query } from '@/lib/db'
import { getStorefrontCategoryName, normalizeStorefrontCategory } from '@/lib/constants/storefront'

const hasDb = () => Boolean(process.env.DATABASE_URL)

export const DEFAULT_TICKER_BRANDS = [
  'Ralph Lauren',
  'Lacoste',
  'Zara',
  'H&M',
  'Tommy Hilfiger',
  'Calvin Klein',
  'Uniqlo',
  "Levi's",
  'Nike',
  'Adidas',
  'Puma',
  'Reebok',
  'Guess',
  'Diesel',
  'Pepe Jeans',
  'Superdry',
  'Mango',
  'Massimo Dutti',
  'Hollister',
  'Abercrombie & Fitch',
  'American Eagle',
  'Gant',
  'Hugo Boss',
  'Armani Exchange',
  'GAP',
  'Marks & Spencer',
]

export const DEFAULT_BILLING_SETTINGS = {
  taxEnabled: true,
  taxRate: 18,
  shippingEnabled: true,
  defaultShippingCost: 0,
}

const defaultHomeSections = () => ({
  hero: [
    {
      slot: 1,
      productId: null,
      imageUrl: '',
      tagline: '',
      title: '',
      subtitle: '',
      buttonText: '',
      buttonLink: '',
      isActive: true,
      product: null,
    },
    {
      slot: 2,
      productId: null,
      imageUrl: '',
      tagline: '',
      title: '',
      subtitle: '',
      buttonText: '',
      buttonLink: '',
      isActive: true,
      product: null,
    },
  ],
  newArrivals: [],
  trending: [],
})

let tablesReady = false

const clampMoney = (value) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.round(n))
}

const normalizeBillingSettings = (value = {}) => ({
  taxEnabled: value.taxEnabled !== false && value.gstEnabled !== false,
  taxRate: Math.min(50, Math.max(0, Number(value.taxRate ?? value.gstRate ?? DEFAULT_BILLING_SETTINGS.taxRate) || 0)),
  shippingEnabled: value.shippingEnabled !== false,
  defaultShippingCost: clampMoney(value.defaultShippingCost ?? value.shippingStandard ?? DEFAULT_BILLING_SETTINGS.defaultShippingCost),
  // Legacy aliases preserved for older storefront code paths.
  gstEnabled: value.taxEnabled !== false && value.gstEnabled !== false,
  gstRate: Math.min(50, Math.max(0, Number(value.taxRate ?? value.gstRate ?? DEFAULT_BILLING_SETTINGS.taxRate) || 0)),
  shippingStandard: clampMoney(value.defaultShippingCost ?? value.shippingStandard ?? DEFAULT_BILLING_SETTINGS.defaultShippingCost),
  shippingExpress: clampMoney(value.defaultShippingCost ?? value.shippingExpress ?? value.shippingStandard ?? DEFAULT_BILLING_SETTINGS.defaultShippingCost),
  shippingOvernight: clampMoney(value.defaultShippingCost ?? value.shippingOvernight ?? value.shippingStandard ?? DEFAULT_BILLING_SETTINGS.defaultShippingCost),
})

async function ensureSiteTables() {
  if (!hasDb() || tablesReady) return
  await query(
    `CREATE TABLE IF NOT EXISTS site_settings (
      key         VARCHAR(80) PRIMARY KEY,
      value       JSONB NOT NULL DEFAULT '{}'::jsonb,
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`
  )
  await query(
    `CREATE TABLE IF NOT EXISTS home_product_slots (
      section     VARCHAR(40) NOT NULL,
      slot        INTEGER NOT NULL,
      product_id  UUID,
      image_url   TEXT,
      tagline     TEXT,
      title       VARCHAR(255),
      subtitle    TEXT,
      button_text TEXT,
      button_link TEXT,
      is_active   BOOLEAN NOT NULL DEFAULT true,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (section, slot)
    )`
  )
  await query('ALTER TABLE home_product_slots ADD COLUMN IF NOT EXISTS image_url TEXT')
  await query('ALTER TABLE home_product_slots ADD COLUMN IF NOT EXISTS tagline TEXT')
  await query('ALTER TABLE home_product_slots ADD COLUMN IF NOT EXISTS button_text TEXT')
  await query('ALTER TABLE home_product_slots ADD COLUMN IF NOT EXISTS button_link TEXT')
  tablesReady = true
}

const mapProduct = (row) => {
  if (!row?.id || row.product_is_active === false) return null
  const category = normalizeStorefrontCategory(row.category || row.category_slug)
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price ? Math.round(Number(row.price) / 100) : null,
    originalPrice: row.compare_price ? Math.round(Number(row.compare_price) / 100) : null,
    brand: row.brand,
    brandSlug: row.brand_slug,
    category,
    categoryName: getStorefrontCategoryName(category),
    badge: row.badge,
    tags: row.tags || [],
    image: row.image_url || null,
    defaultVariantId: row.default_variant_id || null,
    defaultVariantSize: row.default_variant_size || null,
  }
}

const mapSlotRow = (row) => ({
  slot: row.slot,
  productId: row.product_id,
  imageUrl: row.slot_image_url || row.image_url || '',
  tagline: row.tagline || '',
  title: row.title || '',
  subtitle: row.subtitle || '',
  buttonText: row.button_text || '',
  buttonLink: row.button_link || '',
  isActive: row.is_active !== false,
  product: mapProduct(row),
})

export async function getBillingSettings() {
  if (!hasDb()) return { ...DEFAULT_BILLING_SETTINGS }
  try {
    await ensureSiteTables()
    const res = await query('SELECT value FROM site_settings WHERE key = $1', ['billing'])
    if (!res.rows.length) return { ...DEFAULT_BILLING_SETTINGS }
    return normalizeBillingSettings(res.rows[0].value || {})
  } catch (err) {
    console.error('getBillingSettings failed, using defaults:', err)
    return { ...DEFAULT_BILLING_SETTINGS }
  }
}

export async function saveBillingSettings(input) {
  if (!hasDb()) return { ...DEFAULT_BILLING_SETTINGS }
  await ensureSiteTables()
  const value = normalizeBillingSettings(input)
  await query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value,
           updated_at = NOW()`,
    ['billing', JSON.stringify(value)]
  )
  return value
}

export async function getHomeSections() {
  const defaults = defaultHomeSections()
  if (!hasDb()) return defaults

  try {
    await ensureSiteTables()
    const res = await query(
      `SELECT
          s.section, s.slot, s.product_id, s.image_url AS slot_image_url, s.tagline, s.title, s.subtitle, s.button_text, s.button_link, s.is_active,
          p.id, p.name, p.slug, p.price, p.compare_price, p.badge, p.tags, p.is_active AS product_is_active,
          COALESCE(NULLIF(p.brand_name, ''), b.name, '') AS brand,
          COALESCE(NULLIF(b.slug, ''), LOWER(REGEXP_REPLACE(COALESCE(NULLIF(p.brand_name, ''), b.name, ''), '[^a-zA-Z0-9]+', '-', 'g'))) AS brand_slug,
          p.category,
          img.url AS image_url,
          variant.id AS default_variant_id,
          variant.size AS default_variant_size
       FROM home_product_slots s
       LEFT JOIN products p ON p.id = s.product_id
       LEFT JOIN brands b ON p.brand_id = b.id
       LEFT JOIN LATERAL (
         SELECT url FROM product_images
         WHERE product_id = p.id
         ORDER BY is_primary DESC, sort_order ASC
         LIMIT 1
       ) img ON true
       LEFT JOIN LATERAL (
         SELECT id, size
         FROM product_variants
         WHERE product_id = p.id
         ORDER BY (stock > 0) DESC, sort_order ASC, size ASC
         LIMIT 1
       ) variant ON true
       WHERE s.section IN ('hero', 'new_arrivals', 'trending')
       ORDER BY s.section ASC, s.slot ASC`
    )

    const grouped = {
      hero: [],
      newArrivals: [],
      trending: [],
    }
    for (const row of res.rows) {
      const mapped = mapSlotRow(row)
      if (row.section === 'hero') grouped.hero.push(mapped)
      if (row.section === 'new_arrivals') grouped.newArrivals.push(mapped)
      if (row.section === 'trending') grouped.trending.push(mapped)
    }

    grouped.hero = grouped.hero
      .sort((a, b) => a.slot - b.slot)
      .slice(0, 2)

    while (grouped.hero.length < 2) {
      grouped.hero.push({
        slot: grouped.hero.length + 1,
        productId: null,
        imageUrl: '',
        tagline: '',
        title: '',
        subtitle: '',
        buttonText: '',
        buttonLink: '',
        isActive: true,
        product: null,
      })
    }

    grouped.newArrivals = grouped.newArrivals.sort((a, b) => a.slot - b.slot)
    grouped.trending = grouped.trending.sort((a, b) => a.slot - b.slot)

    return grouped
  } catch (err) {
    console.error('getHomeSections failed, using defaults:', err)
    return defaults
  }
}

export async function getStorefrontHomeSections() {
  const sections = await getHomeSections()
  return {
    hero: sections.hero
      .filter((item) => item.isActive && (item.imageUrl || item.title || item.product?.id))
      .slice(0, 2),
    newArrivals: sections.newArrivals
      .filter(item => item.isActive && item.product?.id)
      .slice(0, 20)
      .map(item => item.product),
    trending: sections.trending
      .filter(item => item.isActive && item.product?.id)
      .slice(0, 20)
      .map(item => item.product),
  }
}

export async function saveHomeSections(payload) {
  if (!hasDb()) return defaultHomeSections()
  await ensureSiteTables()
  const hero = Array.isArray(payload?.hero) ? payload.hero.slice(0, 2) : []
  const newArrivals = Array.isArray(payload?.newArrivals) ? payload.newArrivals.slice(0, 20) : []
  const trending = Array.isArray(payload?.trending) ? payload.trending.slice(0, 20) : []

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query("DELETE FROM home_product_slots WHERE section IN ('hero', 'new_arrivals', 'trending')")

    for (let i = 0; i < hero.length; i += 1) {
      const item = hero[i]
      await client.query(
        `INSERT INTO home_product_slots (section, slot, product_id, image_url, tagline, title, subtitle, button_text, button_link, is_active, updated_at)
         VALUES ('hero', $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
        [
          i + 1,
          item?.productId || null,
          item?.imageUrl || '',
          item?.tagline || '',
          item?.title || '',
          item?.subtitle || '',
          item?.buttonText || '',
          item?.buttonLink || '',
          item?.isActive !== false,
        ]
      )
    }

    for (let i = 0; i < newArrivals.length; i += 1) {
      const item = newArrivals[i]
      if (!item?.productId) continue
      await client.query(
        `INSERT INTO home_product_slots (section, slot, product_id, title, subtitle, is_active, updated_at)
         VALUES ('new_arrivals', $1, $2, $3, $4, $5, NOW())`,
        [
          i + 1,
          item.productId,
          item?.title || '',
          item?.subtitle || '',
          item?.isActive !== false,
        ]
      )
    }

    for (let i = 0; i < trending.length; i += 1) {
      const item = trending[i]
      if (!item?.productId) continue
      await client.query(
        `INSERT INTO home_product_slots (section, slot, product_id, title, subtitle, is_active, updated_at)
         VALUES ('trending', $1, $2, $3, $4, $5, NOW())`,
        [
          i + 1,
          item.productId,
          item?.title || '',
          item?.subtitle || '',
          item?.isActive !== false,
        ]
      )
    }

    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }

  return getHomeSections()
}
