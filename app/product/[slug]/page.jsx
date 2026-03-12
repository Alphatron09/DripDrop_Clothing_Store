import ProductDetailClient from '@/components/ProductDetailClient'
import { getProductBySlug, listRelatedProducts } from '@/lib/data/catalog'
import { notFound } from 'next/navigation'

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

export const revalidate = 120

export async function generateMetadata({ params }) {
  const product = await getProductBySlug(params.slug)
  if (!product) {
    return {
      title: 'Product Not Found',
      description: 'The requested product does not exist.',
    }
  }

  const title = `${product.name} | DRIP DROP`
  const description = product.description || `Shop ${product.name} on DRIP DROP.`
  const canonical = `${appUrl.replace(/\/$/, '')}/product/${product.slug || product.id}`

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonical,
      images: product.image ? [{ url: product.image }] : [],
    },
  }
}

export default async function ProductPage({ params }) {
  const product = await getProductBySlug(params.slug)
  if (!product) return notFound()
  const relatedProducts = await listRelatedProducts({
    productId: product.id,
    category: product.category,
    brandSlug: product.brandSlug,
    limit: 8,
  })

  const productUrl = `${appUrl.replace(/\/$/, '')}/product/${product.slug || product.id}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images?.length ? product.images : (product.image ? [product.image] : []),
    description: product.description || '',
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: Number(product.price || 0),
      availability: 'https://schema.org/InStock',
      url: productUrl,
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductDetailClient product={product} relatedProducts={relatedProducts} />
    </>
  )
}
