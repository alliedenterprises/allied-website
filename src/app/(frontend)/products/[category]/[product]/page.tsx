import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ProductBreadcrumbBar } from '@/components/products/ProductBreadcrumbBar'
import { ProductDetail } from '@/components/products/ProductDetail'
import { CtaBanner } from '@/components/sections/CtaBanner'
import { company } from '@/content/company'
import { ctaBanner } from '@/content/home'
import { productsPage } from '@/content/products'
import {
  categoryPath,
  getProductsInCategory,
  getPublishedProduct,
  toCardData,
} from '@/lib/products'
import { pageMetadata } from '@/lib/seo'
import { whatsappProductHref } from '@/lib/whatsapp'

// Rendered on first visit and cached (an empty list keeps the build independent of the database);
// saving a product revalidates it (src/collections/shared.ts). Unknown, draft or wrong-category URLs 404.
export const revalidate = 3600

export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ category: string; product: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, product: slug } = await params
  const product = await getPublishedProduct(category, slug)
  if (!product) return {}

  const base = pageMetadata({
    title: product.metaTitle || `${product.name} in Qatar | Allied Enterprises`,
    description: product.metaDescription || product.shortDescription,
    path: product.href,
  })
  // share the product photo instead of the default site image
  const image = {
    url: product.image.url ?? '',
    width: product.image.width ?? undefined,
    height: product.image.height ?? undefined,
    alt: product.image.alt,
  }
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [image] },
    twitter: { ...base.twitter, card: 'summary_large_image', images: [image.url] },
  }
}

export default async function ProductPage({ params }: Props) {
  const { category, product: slug } = await params
  const product = await getPublishedProduct(category, slug)
  if (!product) notFound()

  const related = (await getProductsInCategory(product.category.id))
    .filter((p) => p.id !== product.id)
    // same sub-category first
    .sort(
      (a, b) =>
        Number(b.subcategory?.id === product.subcategory?.id) -
        Number(a.subcategory?.id === product.subcategory?.id),
    )
    .slice(0, 4)
    .map(toCardData)

  // Only facts shown on the page: no price, stock or reviews are claimed.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(product.model ? { model: product.model } : {}),
    description: product.shortDescription,
    image: product.image.url ? new URL(product.image.url, company.domain).toString() : undefined,
    category: product.subcategory
      ? `${product.category.name} > ${product.subcategory.name}`
      : product.category.name,
    url: `${company.domain}${product.href}`,
    additionalProperty: (product.specifications ?? []).map((spec) => ({
      '@type': 'PropertyValue',
      name: spec.label,
      value: spec.value,
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        // escape "<" so CMS text can never close the script tag
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ProductBreadcrumbBar
        path={product.href}
        name={product.model || product.name}
        narrow
        parents={[
          { name: 'Products', path: productsPage.path },
          { name: product.category.name, path: categoryPath(product.category) },
        ]}
      />
      <ProductDetail
        product={product}
        orderHref={whatsappProductHref(product.name, product.model)}
        contact={productsPage.contact}
        phone={company.phone}
        related={related}
      />
      <CtaBanner
        eyebrow={ctaBanner.eyebrow}
        heading={ctaBanner.heading}
        text={ctaBanner.text}
        cta={ctaBanner.cta}
      />
    </>
  )
}
