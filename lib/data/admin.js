import pool, { query } from '@/lib/db'
import { verifyPassword } from '@/lib/auth'
import { getStorefrontCategoryName, normalizeStorefrontCategory } from '@/lib/constants/storefront'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'
import { slugify } from '@/lib/utils/slugify'
import {
  listRuntimeProducts,
  getRuntimeProduct,
  createRuntimeProduct,
  updateRuntimeProduct,
  deleteRuntimeProduct,
} from '@/lib/data/runtimeProducts'

const hasDb = () => Boolean(process.env.DATABASE_URL)

const mapRuntimeToAdminList = (product) => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  price: product.price,
  originalPrice: product.originalPrice || null,
  brandName: product.brand || '',
  badge: product.badge || '',
  category: normalizeStorefrontCategory(product.category),
  categoryName: getStorefrontCategoryName(product.category),
  freeShipping: product.freeShipping === true,
  stockQuantity: product.variants?.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0) || 0,
  image: product.image || product.images?.[0] || null,
})

const mapRuntimeToAdminDetail = (product) => ({
  id: product.id,
  name: product.name,
  slug: product.slug,
  price: product.price,
  originalPrice: product.originalPrice || null,
  brandName: product.brand || '',
  badge: product.badge || '',
  category: normalizeStorefrontCategory(product.category),
  categoryName: getStorefrontCategoryName(product.category),
  description: product.description || '',
  fabricCare: product.fabric || product.care || '',
  freeShipping: product.freeShipping === true,
  stockQuantity: product.variants?.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0) || 0,
  images: product.images || [],
  variants: (product.variants || []).map((v) => ({
    id: v.id,
    size: v.size || '',
    color: v.color || '',
    price: v.price || '',
    stock: Number(v.stock || 0),
  })),
})

const normalizeEmail = (value) => value?.trim().toLowerCase() || ''

const badgeToTags = (badge) => {
  const normalized = String(badge || '').trim().toLowerCase()
  if (!normalized) return []
  if (normalized === 'bestseller') return ['bestseller']
  if (normalized === 'limited') return ['limited']
  return [normalized]
}

const normalizeVariants = (variants = [], fallbackStock = 0, fallbackPrice = null) => {
  const cleaned = (Array.isArray(variants) ? variants : [])
    .map((variant, index) => ({
      size: String(variant?.size || '').trim().toUpperCase(),
      color: String(variant?.color || '').trim(),
      price: variant?.price === '' || variant?.price == null ? null : Number(variant.price),
      stock: Math.max(0, Number(variant?.stock || 0)),
      sortOrder: index,
    }))
    .filter((variant) => Boolean(variant.size))

  if (!cleaned.length) {
    return [{
      size: 'ONE SIZE',
      color: '',
      price: fallbackPrice,
      stock: Math.max(0, Number(fallbackStock || 0)),
      sortOrder: 0,
    }]
  }

  const seen = new Set()
  for (const variant of cleaned) {
    if (seen.has(variant.size)) {
      throw new Error(`Duplicate variant size: ${variant.size}`)
    }
    seen.add(variant.size)
  }

  return cleaned
}

const mapListRow = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  price: row.price ? Math.round(Number(row.price) / 100) : null,
  originalPrice: row.original_price ? Math.round(Number(row.original_price) / 100) : null,
  brandName: row.brand_name || '',
  badge: row.badge || '',
  category: normalizeStorefrontCategory(row.category),
  categoryName: getStorefrontCategoryName(row.category),
  freeShipping: row.free_shipping === true,
  stockQuantity: Number(row.stock_quantity || 0),
  image: row.image_url || null,
})

const mapProductRow = (row) => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  price: row.price ? Math.round(Number(row.price) / 100) : null,
  originalPrice: row.original_price ? Math.round(Number(row.original_price) / 100) : null,
  brandName: row.brand_name || '',
  badge: row.badge || '',
  category: normalizeStorefrontCategory(row.category),
  categoryName: getStorefrontCategoryName(row.category),
  description: row.description || '',
  fabricCare: row.fabric_care || '',
  freeShipping: row.free_shipping === true,
  stockQuantity: Number(row.stock_quantity || 0),
  images: (row.images || []).map((image) => image.url),
  variants: (row.variants || []).map((variant) => ({
    id: variant.id,
    size: variant.size,
    color: variant.color || '',
    price: variant.price ? Math.round(Number(variant.price) / 100) : '',
    stock: Number(variant.stock || 0),
  })),
})

const resolveSlug = async (client, name, rawSlug, productId = null) => {
  const fallback = slugify(rawSlug || name) || `product-${Date.now()}`
  let slug = fallback
  const params = productId ? [slug, productId] : [slug]
  const where = productId ? 'slug = $1 AND id != $2' : 'slug = $1'
  const existing = await client.query(`SELECT 1 FROM products WHERE ${where} LIMIT 1`, params)
  if (existing.rows.length) {
    slug = `${fallback}-${Math.floor(Math.random() * 1000)}`
  }
  return slug
}

const buildLegacyPricing = (price, originalPrice) => {
  const normalizedPrice = Math.max(0, Number(price || 0))
  const normalizedOriginalPrice = Number.isFinite(Number(originalPrice))
    ? Math.max(normalizedPrice, Number(originalPrice))
    : null

  return {
    pricePaise: Math.round(normalizedPrice * 100),
    originalPricePaise: normalizedOriginalPrice != null ? Math.round(normalizedOriginalPrice * 100) : null,
    basePrice: normalizedOriginalPrice != null ? normalizedOriginalPrice : normalizedPrice,
    discountedPrice: normalizedOriginalPrice != null && normalizedOriginalPrice > normalizedPrice ? normalizedPrice : null,
  }
}

const insertImages = async (client, productId, images = []) => {
  await client.query('DELETE FROM product_images WHERE product_id = $1', [productId])
  for (let index = 0; index < images.length; index += 1) {
    await client.query(
      'INSERT INTO product_images (product_id, url, sort_order, is_primary) VALUES ($1, $2, $3, $4)',
      [productId, images[index], index, index === 0]
    )
  }
}

const syncVariants = async (client, productId, variants, fallbackStock, fallbackPrice) => {
  const normalizedVariants = normalizeVariants(variants, fallbackStock, fallbackPrice)
  await client.query('DELETE FROM product_variants WHERE product_id = $1', [productId])

  let totalStock = 0
  for (const variant of normalizedVariants) {
    const stock = Math.max(0, Number(variant.stock || 0))
    totalStock += stock
    await client.query(
      `INSERT INTO product_variants (product_id, size, color, price, stock, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        productId,
        variant.size,
        variant.color || null,
        Number.isFinite(Number(variant.price)) ? Math.round(Number(variant.price) * 100) : null,
        stock,
        Number(variant.sortOrder || 0),
      ]
    )
  }

  await client.query('UPDATE products SET stock_quantity = $1 WHERE id = $2', [totalStock, productId])
}

export async function authenticateAdmin(email, password) {
  if (!email || !password) return null

  await ensureCommerceSchema()
  const normalizedEmail = normalizeEmail(email)
  const res = await query(
    'SELECT id, email, password, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail]
  )
  const user = res.rows[0]
  if (!user || user.role !== 'admin') return null

  const ok = await verifyPassword(password, user.password)
  if (!ok) return null

  return { id: user.id, email: user.email, role: user.role }
}

export async function listAdminProducts() {
  if (!hasDb()) {
    return listRuntimeProducts().map(mapRuntimeToAdminList)
  }

  await ensureCommerceSchema()
  const res = await query(
    `SELECT
        p.id,
        p.name,
        p.slug,
        p.price,
        COALESCE(p.original_price, p.compare_price) AS original_price,
        COALESCE(NULLIF(p.brand_name, ''), b.name, '') AS brand_name,
        p.badge,
        p.category,
        p.free_shipping,
        p.stock_quantity,
        img.url AS image_url
     FROM products p
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN LATERAL (
       SELECT url
       FROM product_images
       WHERE product_id = p.id
       ORDER BY is_primary DESC, sort_order ASC
       LIMIT 1
     ) img ON true
     ORDER BY p.created_at DESC`
  )

  return res.rows.map(mapListRow)
}

export async function getAdminProduct(id) {
  if (!hasDb()) {
    const product = getRuntimeProduct(id)
    return product ? mapRuntimeToAdminDetail(product) : null
  }

  await ensureCommerceSchema()
  const res = await query(
    `SELECT
        p.id,
        p.name,
        p.slug,
        p.price,
        COALESCE(p.original_price, p.compare_price) AS original_price,
        COALESCE(NULLIF(p.brand_name, ''), b.name, '') AS brand_name,
        p.badge,
        p.category,
        p.description,
        p.fabric_care,
        p.free_shipping,
        p.stock_quantity,
        COALESCE(
          json_agg(DISTINCT jsonb_build_object('url', img.url, 'isPrimary', img.is_primary))
          FILTER (WHERE img.id IS NOT NULL),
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
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN product_images img ON img.product_id = p.id
     LEFT JOIN product_variants v ON v.product_id = p.id
     WHERE p.id = $1
     GROUP BY p.id, b.id`,
    [id]
  )

  const row = res.rows[0]
  if (!row) return null
  return mapProductRow(row)
}

const writeProductRecord = async (client, payload, productId = null) => {
  const price = Number(payload?.price || 0)
  const originalPrice = payload?.originalPrice === '' || payload?.originalPrice == null
    ? null
    : Number(payload.originalPrice)
  const stockQuantity = Math.max(0, Number(payload?.stockQuantity || 0))
  const fabricCare = String(payload?.fabricCare || '').trim()
  const brandName = String(payload?.brandName || '').trim()
  const badge = String(payload?.badge || '').trim().toLowerCase() || null
  const images = Array.isArray(payload?.images) ? payload.images.filter(Boolean) : []
  const tags = badgeToTags(badge)
  const pricing = buildLegacyPricing(price, originalPrice)
  const slug = await resolveSlug(client, payload?.name, payload?.slug, productId)

  let existing = null
  if (productId) {
    const existingRes = await client.query(
      'SELECT category, is_active FROM products WHERE id = $1 LIMIT 1',
      [productId]
    )
    existing = existingRes.rows[0] || null
  }

  const category = normalizeStorefrontCategory(payload?.category, normalizeStorefrontCategory(existing?.category, 'men'))

  const values = [
    String(payload?.name || '').trim(),
    slug,
    String(payload?.description || '').trim(),
    pricing.pricePaise,
    pricing.originalPricePaise,
    pricing.originalPricePaise,
    brandName,
    badge,
    tags,
    fabricCare,
    payload?.freeShipping === true,
    productId ? (payload?.isActive === undefined ? existing?.is_active !== false : payload.isActive !== false) : true,
    category,
    pricing.basePrice,
    pricing.discountedPrice,
  ]

  if (!values[0]) throw new Error('Product name is required')
  if (!pricing.pricePaise) throw new Error('Product price is required')

  const sql = productId
    ? `UPDATE products SET
         name = $1,
         slug = $2,
         description = $3,
         price = $4,
         compare_price = $5,
         original_price = $6,
         brand_name = $7,
         badge = $8,
         tags = $9,
         fabric_care = $10,
         free_shipping = $11,
         is_active = $12,
         category = $13,
         base_price = $14,
         discounted_price = $15,
         fabric = $10,
         care = $10
       WHERE id = $16
       RETURNING id`
    : `INSERT INTO products (
         name, slug, description, price, compare_price, original_price,
         brand_name, badge, tags, fabric_care, free_shipping, is_active,
         category, base_price, discounted_price, fabric, care
       ) VALUES (
         $1, $2, $3, $4, $5, $6,
         $7, $8, $9, $10, $11, $12,
         $13, $14, $15, $10, $10
       )
       RETURNING id`

  const result = await client.query(productId ? sql : sql, productId ? [...values, productId] : values)
  const savedProductId = result.rows[0].id

  await insertImages(client, savedProductId, images)
  await syncVariants(client, savedProductId, payload?.variants, stockQuantity, price)
  return savedProductId
}

export async function createProduct(payload) {
  if (!hasDb()) {
    const product = createRuntimeProduct(payload)
    return product.id
  }

  await ensureCommerceSchema()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const productId = await writeProductRecord(client, payload)
    await client.query('COMMIT')
    return productId
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function updateProduct(id, payload) {
  if (!hasDb()) {
    const product = updateRuntimeProduct(id, payload)
    if (!product) throw new Error('Product not found')
    return true
  }

  await ensureCommerceSchema()
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await writeProductRecord(client, payload, id)
    await client.query('COMMIT')
    return true
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function deleteProduct(id) {
  if (!hasDb()) {
    deleteRuntimeProduct(id)
    return true
  }

  await ensureCommerceSchema()
  await query('DELETE FROM products WHERE id = $1', [id])
  return true
}
