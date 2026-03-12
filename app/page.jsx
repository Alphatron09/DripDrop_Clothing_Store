import HomeClient from '@/components/HomeClient'
import { listBrands, listCategories, listProducts, listTickerItems } from '@/lib/data/catalog'
import { getStorefrontHomeSections } from '@/lib/data/site'

export const revalidate = 120

export default async function HomePage() {
  const curated = await getStorefrontHomeSections()

  const [categories, brands, tickerItems, latestProductsData, trendingProductsData] = await Promise.all([
    listCategories(),
    listBrands(),
    listTickerItems(),
    listProducts({ sort: 'newest', limit: 18, page: 1 }),
    listProducts({ trendingOnly: true, sort: 'newest', limit: 8, page: 1 }),
  ])

  const latestProducts = latestProductsData.products || []
  const topCategories = categories.slice(0, 4)
  const autoGridProducts = latestProducts.slice(0, 8)
  const newArrivals = latestProducts.slice(0, 10)
  const trending = trendingProductsData.products || []
  const looksToCopyProducts = latestProducts.slice(4, 10).length ? latestProducts.slice(4, 10) : latestProducts.slice(0, 6)

  const curatedHeroSlots = (curated.hero || []).filter((slot) => slot && (slot.imageUrl || slot.title || slot.product?.id))

  const heroSlots = curatedHeroSlots.length
    ? curatedHeroSlots
    : [newArrivals[0], trending[0]]
      .filter(Boolean)
      .slice(0, 2)
      .map((product, index) => ({
        slot: index + 1,
        productId: product.id,
        imageUrl: product.image || '',
        tagline: index === 0 ? 'Featured Drop' : 'Trending Pick',
        title: product.name,
        subtitle: index === 0 ? 'Fresh Summer Edit' : 'Going fast',
        buttonText: 'Shop Now',
        buttonLink: `/product/${product.slug || product.id}`,
        isActive: true,
        product,
      }))

  return (
    <HomeClient
      heroSlots={heroSlots}
      newArrivals={newArrivals}
      trending={trending}
      autoGridProducts={autoGridProducts}
      looksToCopyProducts={looksToCopyProducts}
      categories={topCategories}
      brands={brands}
      tickerItems={tickerItems}
    />
  )
}
