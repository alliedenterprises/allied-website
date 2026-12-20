'use client'

import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'

import styles from './ProductSearch.module.css'

/** id of the product list the search filters (CategoryBrowser); Enter scrolls it into view */
export const PRODUCT_RESULTS_ID = 'category-products'

type ProductSearchState = { query: string; setQuery: (query: string) => void }

const NO_SEARCH: ProductSearchState = { query: '', setQuery: () => {} }

const ProductSearchContext = createContext<ProductSearchState | null>(null)

/**
 * Shares the search text between the box in the category banner and the product grid below it.
 * Wrap both in it; key it by category so the search starts empty on every category.
 */
export function ProductSearchProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState('')
  const value = useMemo(() => ({ query, setQuery }), [query])
  return <ProductSearchContext value={value}>{children}</ProductSearchContext>
}

/** The current search; without a provider it is always empty, so the grid shows every product. */
export function useProductSearch(): ProductSearchState {
  return useContext(ProductSearchContext) ?? NO_SEARCH
}

/** Lowercase words; punctuation and spaces only separate them */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** The words of a search; empty when it holds nothing to search for */
export function searchTerms(query: string): string[] {
  const text = normalize(query)
  return text ? text.split(' ') : []
}

/**
 * True when every word of the search appears in one of the fields. Spaces and punctuation are ignored
 * inside the fields too, so "v5l" and "speedface v5l" both find "SpeedFace-V5L".
 */
export function matchesSearch(terms: string[], fields: (string | null | undefined)[]): boolean {
  if (terms.length === 0) return true
  const text = normalize(fields.filter(Boolean).join(' '))
  const joined = text.replace(/ /g, '')
  return terms.every((term) => text.includes(term) || joined.includes(term))
}

/** Search box for the category banner: filters the product grid as you type. */
export function ProductSearchInput({ label, placeholder }: { label: string; placeholder: string }) {
  const { query, setQuery } = useProductSearch()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  // Enter (the keyboard's search key on phones) brings the filtered products into view
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const results = document.getElementById(PRODUCT_RESULTS_ID)
    if (!results) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    results.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }

  function clear() {
    setQuery('')
    inputRef.current?.focus()
  }

  return (
    <form role="search" className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor={inputId} className={styles.srOnly}>
        {label}
      </label>
      <svg className={styles.icon} {...iconProps}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        aria-controls={PRODUCT_RESULTS_ID}
        className={styles.input}
      />
      {query && (
        <button type="button" className={styles.clear} onClick={clear} aria-label="Clear search">
          <svg {...iconProps}>
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </form>
  )
}

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const
