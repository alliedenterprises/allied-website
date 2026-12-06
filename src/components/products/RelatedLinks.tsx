import Link from 'next/link'

import type { CategoryIconName } from '@/content/productIcons'
import { CategoryIcon } from '@/components/ui/CategoryIcon'
import styles from './RelatedLinks.module.css'

type RelatedLink = {
  label: string
  description?: string | null
  href: string
  icon?: CategoryIconName | null
}

/** Sidebar box of internal links (related categories, software and service pages). */
export function RelatedLinks({
  heading,
  links,
}: {
  heading: string
  links: readonly RelatedLink[]
}) {
  if (links.length === 0) return null
  return (
    <nav className={styles.box} aria-labelledby="related-heading">
      <h2 id="related-heading" className={styles.heading}>
        {heading}
      </h2>
      <ul className={styles.list}>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={styles.link}>
              <span className={styles.icon}>
                <CategoryIcon name={link.icon ?? 'shield'} />
              </span>
              <span className={styles.text}>
                <span className={styles.label}>{link.label}</span>
                {link.description && <span className={styles.description}>{link.description}</span>}
              </span>
              <svg
                className={styles.chev}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
