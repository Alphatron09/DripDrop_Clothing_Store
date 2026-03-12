import { query } from '@/lib/db'
import {
  getStorefrontCategoryName,
  isStorefrontCategory,
  normalizeStorefrontCategory,
  STOREFRONT_CATEGORIES,
} from '@/lib/constants/storefront'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { products as mockProducts } from '@/lib/mockData'
import { DEFAULT_TICKER_BRANDS } from '@/lib/data/site'

const hasDb = () => Boolean(process.env.DATABASE_URL)
const brandNameSql = `COALESCE(NULLIF(p.brand_name, ''), b.name, '')`
const brandSlugSql = `COALESCE(NULLIF(b.slug, ''), LOWER(REGEXP_REPLACE(COALESCE(NULLIF(p.brand_name, ''), b.name, ''), '[^a-zA-Z0-9]+', '-', 'g')))`
const effectivePricePaiseSql = `COALESCE(NULLIF(p.price, 0), ROUND(COALESCE(p.discounted_price, p.base_price) * 100))`

const normalizePrice = (row) => {
  if (row.price != null) return Math.round(Number(row.price) / 100)
  if (row.discounted_price != null) return Math.round(Number(row.discounted_price))
  if (row.base_price != null) return Math.round(Number(row.base_price))
  return null
}

const normalizeOriginalPrice = (row) => {
  if (row.original_price != null) return Math.round(Number(row.original_price) / 100)
  if (row.compare_price != null) return Math.round(Number(row.compare_price) / 100)
  if (row.discounted_price != null && row.base_price != null) {
    const base = Math.round(Number(row.base_price))
    const discounted = Math.round(Number(row.discounted_price))
    return base > discounted ? base : null
  }
  return null
}

const normalizeDbProduct = (row) => {
  const category = normalizeStorefrontCategory(row.category || row.category_slug)
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: normalizePrice(row),
    originalPrice: normalizeOriginalPrice(row),
    brand: row.brand || row.brand_name || '',
    brandSlug: row.brand_slug,
    category,
    categoryName: getStorefrontCategoryName(category),
    badge: row.badge,
    tags: row.tags || [],
    image: row.image_url || null,
    hoverImage: row.hover_image_url || null,
    defaultVariantId: row.default_variant_id || null,
    defaultVariantSize: row.default_variant_size || null,
    inStock: row.default_variant_stock == null ? true : Number(row.default_variant_stock) > 0,
    freeShipping: row.free_shipping === true,
    stockQuantity: Number(row.stock_quantity || 0),
  }
}

const normalizeDbProductDetail = (row) => {
  const category = normalizeStorefrontCategory(row.category || row.category_slug)
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: normalizePrice(row),
    originalPrice: normalizeOriginalPrice(row),
    brand: row.brand || row.brand_name || '',
    brandSlug: row.brand_slug,
    category,
    categoryName: getStorefrontCategoryName(category),
    badge: row.badge,
    tags: row.tags || [],
    description: row.description || '',
    fabric: row.fabric || row.fabric_care || '',
    care: row.care || '',
    fabricCare: row.fabric_care || '',
    images: row.images || [],
    variants: row.variants || [],
    defaultVariantId: row.default_variant_id || null,
    defaultVariantSize: row.default_variant_size || null,
    freeShipping: row.free_shipping === true,
    stockQuantity: Number(row.stock_quantity || 0),
  }
}

const normalizeTag = (value) => String(value || '').trim().toLowerCase()
const normalizeCategoryFilter = (value) => {
  const normalized = String(value || '').trim().toLowerCase()
  if (!normalized) return ''
  if (normalized === 'streetwear') return 'men'
  return isStorefrontCategory(normalized) ? normalized : ''
}

const filterMockProducts = ({ q, category, tag, brand, size, minPrice, maxPrice, newOnly, trendingOnly, latestOnly } = {}) => {
  let items = [...mockProducts]
  const normalizedCategory = normalizeCategoryFilter(category)
  const normalizedTag = normalizeTag(tag)
  if (q) {
    const ql = q.toLowerCase()
    items = items.filter(p => p.name.toLowerCase().includes(ql) || p.brand.toLowerCase().includes(ql))
  }
  if (normalizedCategory) {
    items = items.filter((product) => normalizeStorefrontCategory(product.category, 'men') === normalizedCategory)
  }
  if (normalizedTag) {
    items = items.filter(p => p.tags?.includes(normalizedTag) || p.badge === normalizedTag)
  }
  if (brand) {
    items = items.filter(p => p.brand.toLowerCase() === brand.toLowerCase())
  }
  if (size) {
    items = items.filter(p => Array.isArray(p.sizes) && p.sizes.includes(size))
  }
  if (Number.isFinite(minPrice)) {
    items = items.filter(p => Number(p.price || 0) >= Number(minPrice))
  }
  if (Number.isFinite(maxPrice)) {
    items = items.filter(p => Number(p.price || 0) <= Number(maxPrice))
  }
  if (newOnly) {
    items = items.filter(p => p.new || p.badge === 'new' || p.tags?.includes('new'))
  }
  if (trendingOnly) {
    items = items.filter(p => p.featured || p.tags?.includes('trending'))
  }
  if (latestOnly) {
    items = items.filter(p => p.badge === 'new' || p.tags?.includes('new') || p.tags?.includes('latest'))
  }
  return items
}

export async function listProducts({
  q,
  category,
  tag,
  brand,
  size,
  minPrice,
  maxPrice,
  newOnly,
  trendingOnly,
  latestOnly,
  limit = 20,
  page = 1,
  sort = 'newest',
} = {}) {
  if (!hasDb()) {
    const filtered = filterMockProducts({ q, category, tag, brand, size, minPrice, maxPrice, newOnly, trendingOnly, latestOnly })
    const start = (page - 1) * limit
    return {
      products: filtered.slice(start, start + limit),
      total: filtered.length,
      page,
      pages: Math.ceil(filtered.length / limit),
    }
  }

  try {
    await ensureCommerceSchema()
    const filters = ['p.is_active = true']
    const values = []
    const push = (clause, ...params) => {
      let idx = values.length
      const compiled = clause.replace(/\?/g, () => `$${++idx}`)
      values.push(...params)
      filters.push(compiled)
    }

    if (q) {
      const qv = `%${q}%`
      push(`(p.name ILIKE ? OR ${brandNameSql} ILIKE ?)`, qv, qv)
    }
    const normalizedCategory = normalizeCategoryFilter(category)
    if (normalizedCategory) {
      push('p.category = ?', normalizedCategory)
    }
    if (tag) {
      const normalizedTag = normalizeTag(tag)
      push('(p.tags @> ARRAY[?]::text[] OR p.badge = ?)', normalizedTag, normalizedTag)
    }
    if (brand) {
      const brandQuery = `%${brand}%`
      push(`(${brandSlugSql} = ? OR ${brandNameSql} ILIKE ?)`, brand, brandQuery)
    }
    if (size) {
      push('EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.size = ? AND v.stock > 0)', size)
    }
    if (Number.isFinite(minPrice)) {
      push(`${effectivePricePaiseSql} >= ?`, Math.round(Number(minPrice) * 100))
    }
    if (Number.isFinite(maxPrice)) {
      push(`${effectivePricePaiseSql} <= ?`, Math.round(Number(maxPrice) * 100))
    }
    if (newOnly) {
      push('(p.tags @> ARRAY[?]::text[] OR p.badge = ?)', 'new', 'new')
    }
    if (trendingOnly) {
      push('(p.tags @> ARRAY[?]::text[] OR p.is_featured = true)', 'trending')
    }
    if (latestOnly) {
      push('(p.created_at >= NOW() - INTERVAL \'30 days\' OR p.tags @> ARRAY[?]::text[] OR p.tags @> ARRAY[?]::text[] OR p.badge = ?)', 'latest', 'new', 'new')
    }

    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
    const orderBy = (() => {
      if (sort === 'price_asc') return `${effectivePricePaiseSql} ASC`
      if (sort === 'price_desc') return `${effectivePricePaiseSql} DESC`
      if (sort === 'name_asc') return 'p.name ASC'
      if (sort === 'name_desc') return 'p.name DESC'
      return 'p.created_at DESC'
    })()

    const countRes = await query(
      `SELECT COUNT(*)::int AS count
       FROM products p
       LEFT JOIN brands b ON p.brand_id = b.id
       ${where}`,
      values
    )
    const total = countRes.rows[0]?.count || 0

    const offset = (page - 1) * limit
    const listRes = await query(
      `SELECT
          p.id, p.name, p.slug, p.price, p.compare_price, p.original_price, p.base_price, p.discounted_price, p.badge, p.tags, p.category,
          ${brandNameSql} AS brand,
          ${brandSlugSql} AS brand_slug,
          p.free_shipping,
          p.stock_quantity,
          img.url AS image_url,
          hover_img.url AS hover_image_url,
          variant.id AS default_variant_id,
          variant.size AS default_variant_size,
          variant.stock AS default_variant_stock
       FROM products p
       LEFT JOIN brands b ON p.brand_id = b.id
       LEFT JOIN LATERAL (
         SELECT url FROM product_images
         WHERE product_id = p.id
         ORDER BY is_primary DESC, sort_order ASC
         LIMIT 1
       ) img ON true
       LEFT JOIN LATERAL (
         SELECT url FROM product_images
         WHERE product_id = p.id
         ORDER BY sort_order ASC
         OFFSET 1
         LIMIT 1
       ) hover_img ON true
       LEFT JOIN LATERAL (
         SELECT id, size, stock
         FROM product_variants
         WHERE product_id = p.id
         ORDER BY (stock > 0) DESC, sort_order ASC, size ASC
         LIMIT 1
       ) variant ON true
       ${where}
       ORDER BY ${orderBy}
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    )

    return {
      products: listRes.rows.map(normalizeDbProduct),
      total,
      page,
      pages: Math.ceil(total / limit),
    }
  } catch (err) {
    console.error('DB listProducts failed, falling back to mock data:', err)
    const filtered = filterMockProducts({ q, category, tag, brand, size, minPrice, maxPrice, newOnly, trendingOnly, latestOnly })
    const start = (page - 1) * limit
    return {
      products: filtered.slice(start, start + limit),
      total: filtered.length,
      page,
      pages: Math.ceil(filtered.length / limit),
    }
  }
}

export async function getProductBySlug(slug) {
  if (!hasDb()) {
    const product = mockProducts.find(p => p.slug === slug || p.id === slug)
    return product || null
  }

  try {
    await ensureCommerceSchema()
    const res = await query(
      `SELECT
          p.id, p.name, p.slug, p.price, p.compare_price, p.original_price, p.base_price, p.discounted_price, p.badge, p.tags, p.category,
          p.description, p.fabric, p.care, p.fabric_care, p.free_shipping, p.stock_quantity,
          ${brandNameSql} AS brand, ${brandSlugSql} AS brand_slug,
          variant.id AS default_variant_id,
          variant.size AS default_variant_size,
          COALESCE(
            json_agg(DISTINCT jsonb_build_object('url', img.url, 'alt', img.alt, 'isPrimary', img.is_primary)
            ) FILTER (WHERE img.id IS NOT NULL),
            '[]'::json
          ) AS images,
          COALESCE(
            json_agg(DISTINCT jsonb_build_object(
              'id', v.id,
              'size', v.size,
              'color', v.color,
              'price', v.price,
              'stock', v.stock
            )) FILTER (WHERE v.id IS NOT NULL),
            '[]'::json
          ) AS variants
       FROM products p
       LEFT JOIN brands b ON p.brand_id = b.id
       LEFT JOIN product_images img ON img.product_id = p.id
       LEFT JOIN product_variants v ON v.product_id = p.id
       LEFT JOIN LATERAL (
         SELECT id, size
         FROM product_variants
         WHERE product_id = p.id
         ORDER BY (stock > 0) DESC, sort_order ASC, size ASC
         LIMIT 1
       ) variant ON true
       WHERE p.slug = $1 AND p.is_active = true
       GROUP BY p.id, b.id, variant.id, variant.size`,
      [slug]
    )

    const row = res.rows[0]
    if (!row) return null

    const normalized = normalizeDbProductDetail(row)
    normalized.images = (row.images || []).map(i => i.url)
    normalized.variants = (row.variants || []).map(v => ({
      id: v.id,
      size: v.size,
      color: v.color,
      price: v.price ? Math.round(Number(v.price) / 100) : null,
      stock: v.stock ?? 0,
    }))
    normalized.image = normalized.images[0] || null
    return normalized
  } catch (err) {
    console.error('DB getProductBySlug failed, falling back to mock data:', err)
    const product = mockProducts.find(p => p.slug === slug || p.id === slug)
    return product || null
  }
}

export async function listRelatedProducts({ productId, category, brandSlug, limit = 8 } = {}) {
  const safeLimit = Math.min(12, Math.max(1, Number(limit) || 8))
  if (!hasDb()) {
    const related = filterMockProducts({
      category: normalizeTag(category),
      brand: brandSlug,
    }).filter(p => String(p.id) !== String(productId)).slice(0, safeLimit)
    return related
  }

  try {
    await ensureCommerceSchema()
    const normalizedCategory = normalizeCategoryFilter(category)
    const values = [productId || '', normalizedCategory, brandSlug || '', safeLimit]
    const res = await query(
      `SELECT
          p.id, p.name, p.slug, p.price, p.compare_price, p.original_price, p.base_price, p.discounted_price, p.badge, p.tags, p.category,
          ${brandNameSql} AS brand, ${brandSlugSql} AS brand_slug,
          p.free_shipping,
          p.stock_quantity,
          img.url AS image_url,
          hover_img.url AS hover_image_url,
          variant.id AS default_variant_id,
          variant.size AS default_variant_size,
          variant.stock AS default_variant_stock,
          (
            CASE WHEN p.category = $2 AND $2 != '' THEN 2 ELSE 0 END +
            CASE WHEN ${brandSlugSql} = $3 AND $3 != '' THEN 1 ELSE 0 END
          ) AS relevance
       FROM products p
       LEFT JOIN brands b ON p.brand_id = b.id
       LEFT JOIN LATERAL (
         SELECT url FROM product_images
         WHERE product_id = p.id
         ORDER BY is_primary DESC, sort_order ASC
         LIMIT 1
       ) img ON true
       LEFT JOIN LATERAL (
         SELECT url FROM product_images
         WHERE product_id = p.id
         ORDER BY sort_order ASC
         OFFSET 1
         LIMIT 1
       ) hover_img ON true
       LEFT JOIN LATERAL (
         SELECT id, size, stock
         FROM product_variants
         WHERE product_id = p.id
         ORDER BY (stock > 0) DESC, sort_order ASC, size ASC
         LIMIT 1
       ) variant ON true
       WHERE p.is_active = true
         AND p.id::text != $1
         AND (
           ($2 != '' AND p.category = $2)
           OR ($3 != '' AND ${brandSlugSql} = $3)
         )
       ORDER BY relevance DESC, p.created_at DESC
       LIMIT $4`,
      values
    )

    return res.rows.map(normalizeDbProduct)
  } catch (err) {
    console.error('DB listRelatedProducts failed:', err)
    return []
  }
}

export async function listCategories() {
  if (!hasDb()) {
    return STOREFRONT_CATEGORIES.map((category) => ({ ...category, productCount: 0 }))
  }

  try {
    await ensureCommerceSchema()
    const res = await query(
      `SELECT p.category, COUNT(*)::int AS product_count
       FROM products p
       WHERE p.is_active = true
       GROUP BY p.category`
    )

    const counts = new Map(
      res.rows.map((row) => [
        normalizeStorefrontCategory(row.category, 'men'),
        Number(row.product_count || 0),
      ])
    )

    return STOREFRONT_CATEGORIES.map((category) => ({
      ...category,
      productCount: counts.get(category.slug) || 0,
    }))
  } catch (err) {
    console.error('DB listCategories failed, falling back to mock data:', err)
    return STOREFRONT_CATEGORIES.map((category) => ({ ...category, productCount: 0 }))
  }
}

export async function listBrands() {
  if (!hasDb()) {
    return [
      { name: 'Fear of God', slug: 'fear-of-god' },
      { name: 'Off-White', slug: 'off-white' },
      { name: 'Amiri', slug: 'amiri' },
    ]
  }

  try {
    await ensureCommerceSchema()
    const res = await query(
      `SELECT
          MIN(COALESCE(b.id::text, p.id::text)) AS id,
          ${brandNameSql} AS name,
          ${brandSlugSql} AS slug,
          MAX(b.logo_url) AS logo_url,
          COUNT(p.id)::int AS product_count
       FROM products p
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE p.is_active = true
         AND ${brandNameSql} != ''
       GROUP BY ${brandNameSql}, ${brandSlugSql}
       ORDER BY name ASC`
    )

    return res.rows.map(row => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      logoUrl: row.logo_url,
      productCount: row.product_count || 0,
    }))
  } catch (err) {
    console.error('DB listBrands failed, falling back to mock data:', err)
    return [
      { name: 'Fear of God', slug: 'fear-of-god' },
      { name: 'Off-White', slug: 'off-white' },
      { name: 'Amiri', slug: 'amiri' },
    ]
  }
}

export async function listTickerItems() {
  if (!hasDb()) {
    return DEFAULT_TICKER_BRANDS.map((title, index) => ({ id: `default-${index + 1}`, title }))
  }
  try {
    const res = await query(
      `SELECT id, title, sort_order
       FROM banners
       WHERE position = 'ticker' AND is_active = true
       ORDER BY sort_order ASC, created_at DESC`
    )
    return res.rows
  } catch (err) {
    console.error('DB listTickerItems failed, falling back to defaults:', err)
    return DEFAULT_TICKER_BRANDS.map((title, index) => ({ id: `default-${index + 1}`, title }))
  }
}

export async function listAvailableSizes() {
  if (!hasDb()) {
    return ['S', 'M', 'L', 'XL']
  }
  try {
    await ensureCommerceSchema()
    const res = await query(
      `SELECT DISTINCT UPPER(TRIM(size)) AS size
       FROM product_variants
       WHERE stock > 0 AND TRIM(size) != ''
       ORDER BY size ASC`
    )
    const sizes = res.rows.map((row) => row.size)
    return sizes.length > 0 ? sizes : ['S', 'M', 'L', 'XL']
  } catch (err) {
    console.error('DB listAvailableSizes failed:', err)
    return ['S', 'M', 'L', 'XL']
  }
}

export async function listLookbookEntries() {
  if (!hasDb()) {
    return [
      { title: 'Urban Monochrome', subtitle: '4 pieces | From Rs.12,000' },
      { title: 'Golden Hour Luxe', subtitle: '3 pieces | From Rs.18,500' },
      { title: 'Midnight Street', subtitle: '5 pieces | From Rs.8,999' },
    ]
  }
  try {
    const res = await query(
      `SELECT id, title, subtitle, image_url, sort_order
       FROM banners
       WHERE position = 'lookbook' AND is_active = true
       ORDER BY sort_order ASC, created_at DESC`
    )
    return res.rows.map(row => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      imageUrl: row.image_url,
      sortOrder: row.sort_order,
    }))
  } catch (err) {
    console.error('DB listLookbookEntries failed, falling back to defaults:', err)
    return [
      { title: 'Urban Monochrome', subtitle: '4 pieces | From Rs.12,000' },
      { title: 'Golden Hour Luxe', subtitle: '3 pieces | From Rs.18,500' },
      { title: 'Midnight Street', subtitle: '5 pieces | From Rs.8,999' },
    ]
  }
}
