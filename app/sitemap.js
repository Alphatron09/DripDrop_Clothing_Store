import { listProducts } from '@/lib/data/catalog'

const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '')

const toUrl = (path) => `${appUrl}${path}`

export default async function sitemap() {
  const staticRoutes = [
    '/',
    '/shop',
    '/latest',
    '/brands',
    '/lookbook',
    '/cart',
    '/orders',
    '/returns',
  ]

  const entries = staticRoutes.map((path) => ({
    url: toUrl(path),
    lastModified: new Date(),
    changeFrequency: path === '/' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }))

  try {
    const pageSize = 200
    const firstPage = await listProducts({ page: 1, limit: pageSize, sort: 'newest' })
    const allProducts = [...(firstPage.products || [])]
    const totalPages = Math.max(1, Number(firstPage.pages || 1))

    for (let page = 2; page <= totalPages; page += 1) {
      const result = await listProducts({ page, limit: pageSize, sort: 'newest' })
      allProducts.push(...(result.products || []))
    }

    const productEntries = allProducts
      .filter((product) => product?.slug || product?.id)
      .map((product) => ({
        url: toUrl(`/product/${product.slug || product.id}`),
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      }))

    return [...entries, ...productEntries]
  } catch {
    return entries
  }
}
