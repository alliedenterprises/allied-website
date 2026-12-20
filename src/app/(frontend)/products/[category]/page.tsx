import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CategoryBrowser } from '@/components/products/CategoryBrowser'
import {
  CategoryBody,
  CategoryContent,
  CategoryHero,
  type CategoryBanner,
} from '@/components/products/CategorySections'
import { CtaBanner } from '@/components/sections/CtaBanner'
import { ProductBreadcrumbBar } from '@/components/products/ProductBreadcrumbBar'
import { ProductSearchInput, ProductSearchProvider } from '@/components/products/ProductSearch'
import styles from '@/components/products/ProductsLayout.module.css'
import { RelatedLinks } from '@/components/products/RelatedLinks'
import { RichTextContent, hasRichText } from '@/components/products/RichTextContent'
import { company } from '@/content/company'
import { ctaBanner } from '@/content/home'
import { categoryPage, productsPage } from '@/content/products'
import {
  categoryPath,
  getMainCategories,
  getMainCategoryBySlug,
  getProductsInCategory,
  getSubcategoryCounts,
  toCardData,
} from '@/lib/products'
import { pageMetadata } from '@/lib/seo'

// Rendered on first visit and cached (an empty list keeps the build independent of the database);
// saving a category or product revalidates it (src/collections/shared.ts). Unknown slugs and sub-categories 404.
export const revalidate = 3600

export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ category: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: slug } = await params
  const category = await getMainCategoryBySlug(slug)
  if (!category) return {}
  return pageMetadata({
    title: category.metaTitle || `${category.name} in Qatar | Allied Enterprises`,
    description:
      category.metaDescription ||
      category.intro ||
      `${category.name} supplied, installed and supported in Qatar by Allied Enterprises. See models and technical specifications.`,
    path: categoryPath(category),
  })
}

export default async function CategoryPage({ params }: Props) {
  const { category: slug } = await params
  const category = await getMainCategoryBySlug(slug)
  if (!category) notFound()

  const path = categoryPath(category)
  const products = await getProductsInCategory(category.id)
  const subcategories = await getSubcategoryCounts(category.id, products)

  // the category's own related links, or else the other main categories plus the software/service pages
  const relatedLinks =
    category.relatedLinks && category.relatedLinks.length > 0
      ? category.relatedLinks.map((l) => ({
          label: l.label,
          description: l.description,
          href: l.href,
          icon: l.icon,
        }))
      : [
          ...(await getMainCategories())
            .filter((c) => c.id !== category.id)
            .map((c) => ({
              label: c.name,
              description: c.menuDescription,
              href: categoryPath(c),
              icon: c.icon,
            })),
          ...productsPage.serviceLinks,
        ]

  const banners: readonly CategoryBanner[] =
    category.banners && category.banners.length > 0 ? category.banners : categoryPage.defaultBanners
  // "detailed" product display (e.g. Entrance Systems): larger left-aligned cards with label and tag line.
  // The rest of the page is the same as the standard layout.
  const detailed = category.layout === 'detailed'
  const cards = products.map(toCardData)

  const whatsappHref = `${company.helpline.whatsapp}?text=${encodeURIComponent(
    `Hello Allied Enterprises, I would like a quotation for ${category.name}.`,
  )}`

  return (
    <>
      <ProductBreadcrumbBar
        path={path}
        name={category.name}
        narrow
        parents={[{ name: 'Products', path: productsPage.path }]}
      />

      {/* the search box in the banner filters the product grid below it (browser only; all products stay in the HTML) */}
      <ProductSearchProvider key={category.slug}>
        <CategoryHero
          badge={categoryPage.heroBadge}
          location={categoryPage.heroLocation}
          heading={category.heading || category.name}
          intro={category.intro}
          count={products.length}
          whatsappHref={whatsappHref}
          quoteHref={productsPage.contact.href}
          phone={company.phone}
          banners={banners}
          search={
            products.length > 0 && (
              <ProductSearchInput
                label={`Search products in ${category.name}`}
                placeholder={`Search ${category.name}…`}
              />
            )
          }
        />

        <CategoryBody>
          <CategoryBrowser
            products={cards}
            subcategories={subcategories.map((s) => ({
              id: s.id,
              name: s.name,
              icon: s.icon,
              count: s.count,
            }))}
            filterHeading={category.filterHeading || undefined}
            variant={detailed ? 'detailed' : 'compact'}
            related={<RelatedLinks heading="Related products" links={relatedLinks} />}
            empty={
              <p className={styles.empty}>
                Products in this category are being added. For current models and prices,{' '}
                <Link href={productsPage.empty.cta.href}>{productsPage.empty.cta.label}</Link>.
              </p>
            }
          />
        </CategoryBody>
      </ProductSearchProvider>

      {hasRichText(category.content) && (
        <CategoryContent label={`About ${category.name}`}>
          <RichTextContent data={category.content} variant="product" />
        </CategoryContent>
      )}

      <CtaBanner
        eyebrow={ctaBanner.eyebrow}
        heading={ctaBanner.heading}
        text={ctaBanner.text}
        cta={ctaBanner.cta}
      />
    </>
  )
}
