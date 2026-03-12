import { products as mockProducts } from '@/lib/mockData'
import { slugify } from '@/lib/utils/slugify'

const defaultDescription = 'Modern relaxed fit built for everyday wear.'

const sampleProducts = [
  {
    name: 'Relaxed Utility Shirt - Slate',
    slug: 'relaxed-utility-shirt-slate',
    brand: 'Dripdrop Studio',
    category: 'men',
    price: 1899,
    originalPrice: 2399,
    badge: 'new',
    tags: ['new', 'latest', 'trending', 'streetwear'],
    description: 'Relaxed utility shirt with oversized pockets and soft texture.',
    fabric: 'Cotton twill blend',
    care: 'Machine wash cold',
    images: ['/images/products/sample-01.svg'],
    variants: [
      { size: 'S', color: 'Slate', price: 1899, stock: 18 },
      { size: 'M', color: 'Slate', price: 1899, stock: 24 },
      { size: 'L', color: 'Slate', price: 1899, stock: 20 },
      { size: 'XL', color: 'Slate', price: 1899, stock: 12 },
    ],
    isFeatured: true,
    isActive: true,
  },
  {
    name: 'Essential Wide Cargo - Onyx',
    slug: 'essential-wide-cargo-onyx',
    brand: 'Dripdrop Studio',
    category: 'men',
    price: 2199,
    originalPrice: 2799,
    badge: 'trending',
    tags: ['trending', 'streetwear', 'latest'],
    description: 'Wide-leg cargo with drawcord waist and utility pocketing.',
    fabric: 'Heavy cotton canvas',
    care: 'Machine wash cold, line dry',
    images: ['/images/products/sample-02.svg'],
    variants: [
      { size: 'S', color: 'Onyx', price: 2199, stock: 13 },
      { size: 'M', color: 'Onyx', price: 2199, stock: 18 },
      { size: 'L', color: 'Onyx', price: 2199, stock: 14 },
      { size: 'XL', color: 'Onyx', price: 2199, stock: 9 },
    ],
    isFeatured: true,
    isActive: true,
  },
  {
    name: 'Boxy Knit Polo - Sand',
    slug: 'boxy-knit-polo-sand',
    brand: 'Dripdrop Core',
    category: 'men',
    price: 1699,
    originalPrice: 2099,
    badge: 'sale',
    tags: ['sale', 'latest'],
    description: 'Boxy short-sleeve knit polo with tonal collar detail.',
    fabric: 'Viscose cotton knit',
    care: 'Hand wash recommended',
    images: ['/images/products/sample-03.svg'],
    variants: [
      { size: 'S', color: 'Sand', price: 1699, stock: 10 },
      { size: 'M', color: 'Sand', price: 1699, stock: 17 },
      { size: 'L', color: 'Sand', price: 1699, stock: 13 },
      { size: 'XL', color: 'Sand', price: 1699, stock: 8 },
    ],
    isFeatured: false,
    isActive: true,
  },
  {
    name: 'Panelled Varsity Jacket - Bone',
    slug: 'panelled-varsity-jacket-bone',
    brand: 'Urban Foundry',
    category: 'men',
    price: 3299,
    originalPrice: 3999,
    badge: 'new',
    tags: ['new', 'trending', 'streetwear'],
    description: 'Statement varsity silhouette with contrast sleeves.',
    fabric: 'Wool blend with faux leather panels',
    care: 'Dry clean only',
    images: ['/images/products/sample-04.svg'],
    variants: [
      { size: 'S', color: 'Bone', price: 3299, stock: 7 },
      { size: 'M', color: 'Bone', price: 3299, stock: 12 },
      { size: 'L', color: 'Bone', price: 3299, stock: 10 },
      { size: 'XL', color: 'Bone', price: 3299, stock: 6 },
    ],
    isFeatured: true,
    isActive: true,
  },
  {
    name: 'Flow Pleated Trousers - Charcoal',
    slug: 'flow-pleated-trousers-charcoal',
    brand: 'Dripdrop Core',
    category: 'men',
    price: 1999,
    originalPrice: 2499,
    badge: 'exclusive',
    tags: ['latest', 'luxury', 'exclusive'],
    description: 'Relaxed pleated trousers cut for smart casual looks.',
    fabric: 'Poly viscose suiting',
    care: 'Machine wash gentle',
    images: ['/images/products/sample-05.svg'],
    variants: [
      { size: 'S', color: 'Charcoal', price: 1999, stock: 10 },
      { size: 'M', color: 'Charcoal', price: 1999, stock: 14 },
      { size: 'L', color: 'Charcoal', price: 1999, stock: 11 },
      { size: 'XL', color: 'Charcoal', price: 1999, stock: 8 },
    ],
    isFeatured: false,
    isActive: true,
  },
  {
    name: 'Textured Resort Co-ord Shirt - Ivory',
    slug: 'textured-resort-coord-shirt-ivory',
    brand: 'Dripdrop Studio',
    category: 'women',
    price: 1799,
    originalPrice: 2299,
    badge: 'new',
    tags: ['new', 'women', 'latest'],
    description: 'Breathable co-ord shirt with subtle texture and relaxed drape.',
    fabric: 'Rayon linen blend',
    care: 'Machine wash cold',
    images: ['/images/products/sample-06.svg'],
    variants: [
      { size: 'S', color: 'Ivory', price: 1799, stock: 12 },
      { size: 'M', color: 'Ivory', price: 1799, stock: 16 },
      { size: 'L', color: 'Ivory', price: 1799, stock: 12 },
      { size: 'XL', color: 'Ivory', price: 1799, stock: 6 },
    ],
    isFeatured: true,
    isActive: true,
  },
  {
    name: 'High-Waist Utility Skort - Olive',
    slug: 'high-waist-utility-skort-olive',
    brand: 'Urban Foundry',
    category: 'women',
    price: 1599,
    originalPrice: 1999,
    badge: 'trending',
    tags: ['trending', 'women', 'streetwear'],
    description: 'Skort silhouette with flap pockets and belt loop details.',
    fabric: 'Cotton stretch twill',
    care: 'Machine wash cold',
    images: ['/images/products/sample-07.svg'],
    variants: [
      { size: 'S', color: 'Olive', price: 1599, stock: 11 },
      { size: 'M', color: 'Olive', price: 1599, stock: 14 },
      { size: 'L', color: 'Olive', price: 1599, stock: 9 },
      { size: 'XL', color: 'Olive', price: 1599, stock: 5 },
    ],
    isFeatured: true,
    isActive: true,
  },
  {
    name: 'Ribbed Daywear Maxi Dress - Black',
    slug: 'ribbed-daywear-maxi-dress-black',
    brand: 'Dripdrop Muse',
    category: 'women',
    price: 2399,
    originalPrice: 2999,
    badge: 'sale',
    tags: ['sale', 'women', 'latest'],
    description: 'Minimal ribbed maxi with side slit and sleek contour fit.',
    fabric: 'Ribbed cotton elastane',
    care: 'Machine wash cold',
    images: ['/images/products/sample-08.svg'],
    variants: [
      { size: 'S', color: 'Black', price: 2399, stock: 8 },
      { size: 'M', color: 'Black', price: 2399, stock: 12 },
      { size: 'L', color: 'Black', price: 2399, stock: 10 },
      { size: 'XL', color: 'Black', price: 2399, stock: 4 },
    ],
    isFeatured: false,
    isActive: true,
  },
]

const clone = (value) => JSON.parse(JSON.stringify(value))

const normalizeSizeList = (input = [], variants = []) => {
  if (Array.isArray(input) && input.length) return [...new Set(input.filter(Boolean))]
  const fromVariants = variants.map(variant => variant?.size).filter(Boolean)
  return [...new Set(fromVariants)]
}

const normalizeVariantPrice = (variantPrice, productPrice) => {
  const candidate = Number(variantPrice)
  if (Number.isFinite(candidate) && candidate > 0) return Math.round(candidate)
  return Math.round(Number(productPrice) || 0)
}

const normalizeVariant = (variant = {}, index, productId, productPrice) => ({
  id: variant.id || `${productId}-v${index + 1}`,
  size: (variant.size || '').toString().trim(),
  color: (variant.color || '').toString().trim() || null,
  price: normalizeVariantPrice(variant.price, productPrice),
  stock: Math.max(0, Number(variant.stock) || 0),
})

const normalizeProduct = (raw = {}, index = 0, prefix = 'sample') => {
  const baseSlug = raw.slug || slugify(raw.name || `${prefix}-${index + 1}`) || `${prefix}-${index + 1}`
  const id = raw.id || `${prefix}-${index + 1}-${baseSlug}`
  const price = Math.max(0, Math.round(Number(raw.price) || 0))
  const originalPrice = Number(raw.originalPrice)
  const variants = (raw.variants || []).map((variant, vIndex) => normalizeVariant(variant, vIndex, id, price))
  const normalized = {
    id,
    name: raw.name || `Sample Product ${index + 1}`,
    slug: baseSlug,
    brand: raw.brand || 'Dripdrop',
    category: raw.category === 'women' ? 'women' : 'men',
    price,
    originalPrice: Number.isFinite(originalPrice) && originalPrice > price ? Math.round(originalPrice) : null,
    badge: raw.badge || null,
    tags: Array.isArray(raw.tags) ? [...new Set(raw.tags.filter(Boolean))] : [],
    description: raw.description || defaultDescription,
    fabric: raw.fabric || '',
    care: raw.care || '',
    images: Array.isArray(raw.images) && raw.images.length ? [...raw.images] : [raw.image || null].filter(Boolean),
    image: raw.image || raw.images?.[0] || null,
    variants,
    sizes: normalizeSizeList(raw.sizes, variants),
    isFeatured: raw.isFeatured === true || raw.featured === true,
    isActive: raw.isActive !== false,
    createdAt: raw.createdAt || new Date().toISOString(),
  }
  if (!normalized.image) normalized.image = null
  if (!normalized.images.length && normalized.image) normalized.images = [normalized.image]
  return normalized
}

const initialProducts = [
  ...mockProducts.map((product, index) => normalizeProduct(product, index, 'mock')),
  ...sampleProducts.map((product, index) => normalizeProduct(product, index, 'seed')),
]

let runtimeProducts = clone(initialProducts)
let runtimeCounter = 0

export function getSampleProductSeed() {
  return sampleProducts.map((product, index) => normalizeProduct(product, index, 'seed'))
}

export function listRuntimeProducts() {
  return clone(runtimeProducts).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

export function getRuntimeProduct(id) {
  if (!id) return null
  const found = runtimeProducts.find(product => String(product.id) === String(id))
  return found ? clone(found) : null
}

const nextRuntimeId = () => {
  runtimeCounter += 1
  return `runtime-${Date.now()}-${runtimeCounter}`
}

const ensureUniqueSlug = (candidate, ignoreId = null) => {
  const base = slugify(candidate) || `product-${Date.now()}`
  let attempt = base
  let seq = 1
  while (runtimeProducts.some(product => product.slug === attempt && String(product.id) !== String(ignoreId || ''))) {
    seq += 1
    attempt = `${base}-${seq}`
  }
  return attempt
}

export function createRuntimeProduct(payload = {}) {
  const id = payload.id || nextRuntimeId()
  const normalized = normalizeProduct(
    {
      ...payload,
      id,
      slug: ensureUniqueSlug(payload.slug || payload.name || id),
      createdAt: new Date().toISOString(),
    },
    runtimeProducts.length,
    'runtime'
  )
  runtimeProducts = [normalized, ...runtimeProducts]
  return clone(normalized)
}

export function updateRuntimeProduct(id, payload = {}) {
  const index = runtimeProducts.findIndex(product => String(product.id) === String(id))
  if (index < 0) return null
  const current = runtimeProducts[index]
  const merged = normalizeProduct(
    {
      ...current,
      ...payload,
      id: current.id,
      slug: ensureUniqueSlug(payload.slug || current.slug || current.name, current.id),
      createdAt: current.createdAt || new Date().toISOString(),
    },
    index,
    'runtime'
  )
  runtimeProducts[index] = merged
  return clone(merged)
}

export function deleteRuntimeProduct(id) {
  const before = runtimeProducts.length
  runtimeProducts = runtimeProducts.filter(product => String(product.id) !== String(id))
  return runtimeProducts.length !== before
}

export function seedRuntimeProducts() {
  const seeds = getSampleProductSeed()
  let added = 0
  for (const seed of seeds) {
    const exists = runtimeProducts.some(
      product => product.slug === seed.slug || String(product.name).toLowerCase() === String(seed.name).toLowerCase()
    )
    if (exists) continue
    runtimeProducts.unshift(clone(seed))
    added += 1
  }
  return {
    added,
    skipped: seeds.length - added,
    total: runtimeProducts.length,
  }
}
