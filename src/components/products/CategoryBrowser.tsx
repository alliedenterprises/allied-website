'use client'

import { useState, type ReactNode } from 'react'

import type { CategoryIconName } from '@/content/productIcons'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import { ProductCard, type ProductCardData } from './ProductCard'
import { PRODUCT_RESULTS_ID, matchesSearch, searchTerms, useProductSearch } from './ProductSearch'
import styles from './CategoryBrowser.module.css'

type Subcategory = { id: number; name: string; icon?: CategoryIconName | null; count: number }

type CategoryBrowserProps = {
  products: ProductCardData[]
  subcategories: Subcategory[]
  /** Server-rendered "Related" box shown under the filter */
  related?: ReactNode
  /** Shown when the category has no published products yet */
  empty: ReactNode
  /** Heading above the filter list */
  filterHeading?: string
  /** compact: 3 small cards per row. detailed: larger cards with label, tags and description */
  variant?: 'compact' | 'detailed'
}

/**
 * Category page body: "Shop by category" filter in a sidebar and the product grid.
 * Every product is in the server-rendered HTML (the default view is "All products", no search), so all of
 * them are crawlable; the filter and the banner's search (ProductSearch) only hide cards in the browser.
 */
export function CategoryBrowser({
  products,
  subcategories,
  related,
  empty,
  filterHeading = 'Shop by category',
  variant = 'compact',
}: CategoryBrowserProps) {
  const [selected, setSelected] = useState<number | 'all'>('all')
  const { query, setQuery } = useProductSearch()
  const terms = searchTerms(query)
  const searching = terms.length > 0

  const inSubcategory =
    selected === 'all' ? products : products.filter((p) => p.subcategoryId === selected)
  const visible = searching
    ? inSubcategory.filter((p) => matchesSearch(terms, [p.title, p.model, p.badge, p.tags]))
    : inSubcategory
  const subcategoryName =
    selected === 'all' ? null : subcategories.find((s) => s.id === selected)?.name
  const options = [
    { id: 'all' as const, name: 'All Products', icon: null, count: products.length },
    ...subcategories,
  ]

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar} aria-label="Product filters and related links">
        {subcategories.length > 0 && (
          <section className={styles.box} aria-labelledby="shop-by-heading">
            <h2 id="shop-by-heading" className={styles.boxHeading}>
              {filterHeading}
            </h2>
            <ul className={styles.filters}>
              {options.map((o) => {
                const active = selected === o.id
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      className={`${styles.filter} ${active ? styles.active : ''}`}
                      aria-pressed={active}
                      onClick={() => setSelected(o.id)}
                    >
                      <CategoryIcon
                        name={o.id === 'all' ? 'grid' : o.icon}
                        className={styles.filterIcon}
                      />
                      <span className={styles.filterName}>{o.name}</span>
                      <span className={styles.count}>{o.count}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        {related}
      </aside>

      <div className={styles.main} id={PRODUCT_RESULTS_ID}>
        {products.length === 0 ? (
          empty
        ) : (
          <>
            <p className={styles.status} aria-live="polite">
              Showing <strong>{visible.length}</strong>
              {searching && <> of {inSubcategory.length}</>}{' '}
              {(searching ? inSubcategory.length : visible.length) === 1 ? 'product' : 'products'}
              {subcategoryName && <> in {subcategoryName}</>}
              {searching && <> for “{query.trim()}”</>}
            </p>
            {visible.length > 0 ? (
              <ul className={`${styles.grid} ${variant === 'detailed' ? styles.gridDetailed : ''}`}>
                {visible.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} eager={i < 3} variant={variant} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className={styles.noResults}>
                <p className={styles.noResultsText}>
                  No products match “{query.trim()}”{subcategoryName && <> in {subcategoryName}</>}.
                  Check the spelling or try a model number.
                </p>
                <button type="button" className={styles.clearSearch} onClick={() => setQuery('')}>
                  Clear search
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
