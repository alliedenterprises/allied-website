import type { Metadata } from 'next'
import Link from 'next/link'

import { CtaBanner } from '@/components/sections/CtaBanner'
import { ProductBreadcrumbBar } from '@/components/products/ProductBreadcrumbBar'
import { ProductCard, WhatsAppIcon } from '@/components/products/ProductCard'
import styles from '@/components/products/ProductsLayout.module.css'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { company } from '@/content/company'
import { ctaBanner } from '@/content/home'
import { productsPage } from '@/content/products'
import { categoryPath, getMainCategories, getPublishedProducts, toCardData } from '@/lib/products'
import { pageMetadata } from '@/lib/seo'

// Categories and products come from Payload; saving either revalidates /products/ (src/collections/shared.ts).
// The hourly refresh is a fallback, e.g. when the build ran against a different database.
export const revalidate = 3600

/** Products shown per category on the overview; "View all" opens the category page. */
const PER_CATEGORY = 4

export const metadata: Metadata = pageMetadata({
  title: productsPage.title,
  description: productsPage.description,
  path: productsPage.path,
})

export default async function ProductsPage() {
  const [categories, products] = await Promise.all([getMainCategories(), getPublishedProducts()])
  const groups = categories
    .map((category) => ({
      category,
      products: products.filter((p) => p.category.id === category.id),
    }))
    .filter((g) => g.products.length > 0)

  return (
    <>
      <ProductBreadcrumbBar path={productsPage.path} name="Products" parents={[]} />

      <section className={styles.head} aria-labelledby="page-heading">
        <div className={styles.headText}>
          <h1 id="page-heading" className={styles.heading}>
            {productsPage.heading}
          </h1>
          <p className={styles.intro}>{productsPage.intro}</p>
        </div>
        <div className={styles.headActions}>
          <a
            href={`${company.helpline.whatsapp}?text=${encodeURIComponent(productsPage.quoteGeneral)}`}
            className={styles.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon />
            WhatsApp Enquiry
          </a>
          <Link href={productsPage.contact.href} className={styles.secondary}>
            Request a Quote
          </Link>
        </div>
      </section>

      <div className={styles.body}>
        {categories.length > 0 && (
          <nav aria-label="Product categories">
            <ul className={styles.categories}>
              {categories.map((c) => {
                const count = products.filter((p) => p.category.id === c.id).length
                return (
                  <li key={c.id}>
                    <Link href={categoryPath(c)} className={styles.categoryCard}>
                      <span className={styles.categoryIcon}>
                        <CategoryIcon name={c.icon} />
                      </span>
                      <span className={styles.categoryText}>
                        <span className={styles.categoryName}>{c.name}</span>
                        <span className={styles.categoryMeta}>
                          {c.menuDescription ?? `${count} ${count === 1 ? 'product' : 'products'}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        )}

        {groups.length === 0 ? (
          <p className={styles.empty}>
            {productsPage.empty.text}{' '}
            <Link href={productsPage.empty.cta.href}>{productsPage.empty.cta.label}</Link>.
          </p>
        ) : (
          groups.map(({ category, products: items }, gi) => (
            <section
              key={category.id}
              className={styles.group}
              aria-labelledby={`${category.slug}-heading`}
            >
              <div className={styles.groupHead}>
                <div>
                  <h2 id={`${category.slug}-heading`} className={styles.groupHeading}>
                    {category.name}
                  </h2>
                  <p className={styles.groupCount}>
                    {items.length} {items.length === 1 ? 'product' : 'products'}
                  </p>
                </div>
                <Link href={categoryPath(category)} className={styles.viewAll}>
                  View all <span className={styles.srOnly}>{category.name}</span>{' '}
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
              <ul className={styles.grid}>
                {items.slice(0, PER_CATEGORY).map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={toCardData(p)} eager={gi === 0 && i < 4} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <CtaBanner
        eyebrow={ctaBanner.eyebrow}
        heading={ctaBanner.heading}
        text={ctaBanner.text}
        cta={ctaBanner.cta}
      />
    </>
  )
}
