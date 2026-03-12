export const STOREFRONT_CATEGORIES = [
  { slug: 'men', name: 'Men' },
  { slug: 'women', name: 'Women' },
  { slug: 'luxury', name: 'Luxury' },
  { slug: 'sale', name: 'Sale' },
]

export const STOREFRONT_CATEGORY_MAP = Object.fromEntries(
  STOREFRONT_CATEGORIES.map((category) => [category.slug, category.name])
)

export function isStorefrontCategory(value) {
  return Object.prototype.hasOwnProperty.call(STOREFRONT_CATEGORY_MAP, String(value || '').trim().toLowerCase())
}

export function normalizeStorefrontCategory(value, fallback = 'men') {
  const normalized = String(value || '').trim().toLowerCase()

  if (normalized === 'streetwear') {
    return 'men'
  }

  if (isStorefrontCategory(normalized)) {
    return normalized
  }

  return fallback
}

export function getStorefrontCategoryName(value) {
  const normalized = normalizeStorefrontCategory(value)
  return STOREFRONT_CATEGORY_MAP[normalized] || STOREFRONT_CATEGORY_MAP.men
}
