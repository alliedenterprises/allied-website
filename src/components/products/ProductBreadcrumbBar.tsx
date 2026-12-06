import { Breadcrumbs } from '@/components/seo/Breadcrumbs'
import styles from './ProductBreadcrumbBar.module.css'

type Crumb = { name: string; path: string }

type ProductBreadcrumbBarProps = {
  path: string
  name: string
  parents: readonly Crumb[]
  /** align with the narrower 1104px product-page column instead of the listing pages' edge */
  narrow?: boolean
}

/** Full-width navy strip under the header with the breadcrumb (and its BreadcrumbList JSON-LD). */
export function ProductBreadcrumbBar({
  path,
  name,
  parents,
  narrow = false,
}: ProductBreadcrumbBarProps) {
  return (
    <div className={`${styles.bar} ${narrow ? styles.narrow : ''}`}>
      <div className={styles.inner}>
        <Breadcrumbs path={path} fallbackName={name} parents={parents} onDark />
      </div>
    </div>
  )
}
