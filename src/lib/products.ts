import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'

import type { ProductCardData } from '@/components/products/ProductCard'
import type { Media, Product, ProductCategory } from '@/payload-types'
import { whatsappProductHref } from './whatsapp'

const isNextProductionBuild = process.env.NEXT_PHASE === 'phase-production-build'

/** A published product with its uploads and categories populated, plus its public path. */
export type PublicProduct = Omit<Product, 'image' | 'datasheet' | 'category' | 'subcategory'> & {
  image: Media
  datasheet: Media | null
  category: ProductCategory
  subcategory: ProductCategory | null
  /** /products/<category>/<product>/ */
  href: string
}

/** A sub-category with how many published products it holds (sidebar filter). */
export type SubcategoryCount = Pick<ProductCategory, 'id' | 'name' | 'slug' | 'icon'> & {
  count: number
}

/** Narrows a populated relation (depth >= 1) to its document. */
function populated<T extends object>(value: number | T | null | undefined): T | null {
  return value && typeof value === 'object' ? value : null
}

/**
 * With `trailingSlash: true` Payload returns file URLs like /api/media/file/x.webp/ — that path 308-redirects
 * to the slash-less one, and next/image rejects the redirect (400), so the image would not load.
 */
function asMedia(value: number | Media | null | undefined): Media | null {
  const media = populated(value)
  return media?.url ? { ...media, url: media.url.replace(/\/+$/, '') } : media
}

export function categoryPath(category: Pick<ProductCategory, 'slug'>): string {
  return `/products/${category.slug}/`
}

function toPublic(product: Product): PublicProduct | null {
  const image = asMedia(product.image)
  const category = populated(product.category)
  // without an image or a main category the product cannot be shown or given a URL
  if (!image?.url || !category || category.parent) return null
  return {
    ...product,
    image,
    datasheet: asMedia(product.datasheet),
    category,
    subcategory: populated(product.subcategory),
    href: `${categoryPath(category)}${product.slug}/`,
  }
}

/** The plain data a product card needs (safe to pass to the client-side category filter). */
export function toCardData(p: PublicProduct): ProductCardData {
  return {
    id: p.id,
    title: p.cardTitle || p.name,
    model: p.model,
    href: p.href,
    orderHref: whatsappProductHref(p.name, p.model),
    image: {
      url: p.image.url ?? '',
      width: p.image.width ?? 600,
      height: p.image.height ?? 600,
      alt: p.image.alt,
    },
    subcategoryId: p.subcategory?.id ?? null,
    badge: p.cardBadge ?? null,
    tags: p.cardTags ?? null,
  }
}

/** All categories (main and sub), in editor order. Categories are public, so no access filtering is needed. */
export const getCategories = cache(async (): Promise<ProductCategory[]> => {
  if (isNextProductionBuild) return []
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'product-categories',
    depth: 0,
    limit: 200,
    pagination: false,
    sort: ['order', 'name'],
  })
  return docs
})

export async function getMainCategories(): Promise<ProductCategory[]> {
  return (await getCategories()).filter((c) => !c.parent)
}

export async function getMainCategoryBySlug(slug: string): Promise<ProductCategory | null> {
  return (await getMainCategories()).find((c) => c.slug === slug) ?? null
}

/**
 * Published products only: access is applied as for an anonymous visitor (`overrideAccess: false`, no user),
 * so drafts never reach the public site even when called from a signed-in request.
 */
export const getPublishedProducts = cache(async (): Promise<PublicProduct[]> => {
  if (isNextProductionBuild) return []
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'products',
    overrideAccess: false,
    draft: false,
    depth: 1,
    limit: 1000,
    pagination: false,
    sort: ['order', 'name'],
    where: { _status: { equals: 'published' } },
  })
  return docs.map(toPublic).filter((p): p is PublicProduct => p !== null)
})

export async function getProductsInCategory(categoryId: number): Promise<PublicProduct[]> {
  return (await getPublishedProducts()).filter((p) => p.category.id === categoryId)
}

/** Sub-categories of a main category that hold at least one of the given products, with counts. */
export async function getSubcategoryCounts(
  categoryId: number,
  products: PublicProduct[],
): Promise<SubcategoryCount[]> {
  const subs = (await getCategories()).filter((c) => {
    const parent = typeof c.parent === 'object' ? c.parent?.id : c.parent
    return parent === categoryId
  })
  return subs
    .map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      icon: s.icon,
      count: products.filter((p) => p.subcategory?.id === s.id).length,
    }))
    .filter((s) => s.count > 0)
}

export const getPublishedProduct = cache(
  async (categorySlug: string, productSlug: string): Promise<PublicProduct | null> => {
    const products = await getPublishedProducts()
    return products.find((p) => p.slug === productSlug && p.category.slug === categorySlug) ?? null
  },
)

/** Main categories for the header "Products" menu. Never throws: without the database the menu shows no sub-items. */
export async function getMenuCategories(): Promise<
  Pick<ProductCategory, 'name' | 'slug' | 'icon'>[]
> {
  try {
    return (await getMainCategories()).map(({ name, slug, icon }) => ({ name, slug, icon }))
  } catch (error) {
    console.error('menu: could not load product categories', error)
    return []
  }
}
