import Link from 'next/link'
import type { ReactNode } from 'react'

import { WhatsAppIcon } from './ProductCard'
import styles from './CategorySections.module.css'

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

function ArrowIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg {...iconProps}>
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  )
}

type Phone = { display: string; href: string }

/* ---------- Info links shown inside the banner (from Payload, or the defaults) ---------- */
export type CategoryBanner = {
  tone?: 'blue' | 'green' | null
  highlight: string
  /** Editor's note only: not shown since the banner was made compact (2026-12-07) */
  text?: string | null
  buttonLabel: string
  href: string
}

/* ---------- Navy banner: badge, count, H1, intro, one row of info links; quick actions + search ---------- */
export function CategoryHero({
  badge,
  location,
  heading,
  intro,
  count,
  whatsappHref,
  quoteHref,
  phone,
  banners,
  search,
}: {
  badge: string
  location: string
  heading: string
  intro?: string | null
  count: number
  whatsappHref: string
  quoteHref: string
  phone: Phone
  /** compact info cards under the heading row, inside the banner (keeps the products high on the screen) */
  banners: readonly CategoryBanner[]
  /** product search shown under the quick actions (ProductSearchInput) */
  search?: ReactNode
}) {
  const countText = `${count} ${count === 1 ? 'product' : 'products'}`
  return (
    <section className={styles.hero} aria-labelledby="page-heading">
      <div className={`${styles.container} ${styles.heroInner}`}>
        <div className={styles.heroText}>
          <p className={styles.heroMeta}>
            <span className={styles.heroBadge}>
              <ShieldIcon />
              {badge}
            </span>
            <span className={styles.heroMetaItem}>{location}</span>
            <span className={styles.heroMetaItem}>{countText}</span>
          </p>
          <h1 id="page-heading" className={styles.heroHeading}>
            {heading}
          </h1>
          {intro && <p className={styles.heroIntro}>{intro}</p>}

          {banners.length > 0 && (
            <ul className={styles.heroLinks}>
              {banners.map((b) => (
                <li
                  key={b.href + b.highlight}
                  className={`${styles.heroLink} ${b.tone === 'green' ? styles.green : styles.blue}`}
                >
                  {b.highlight}
                  <Link href={b.href} className={styles.heroLinkButton}>
                    {b.buttonLabel}
                    <ArrowIcon />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={styles.heroAside}>
          <div className={styles.heroActions}>
            <a
              href={whatsappHref}
              className={styles.heroWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon />
              WhatsApp
              <span className={styles.srOnly}> (opens in a new tab)</span>
            </a>
            <Link href={quoteHref} className={styles.heroQuote}>
              Get a Quote
              <ArrowIcon />
            </Link>
            <a href={phone.href} className={styles.heroCall}>
              <PhoneIcon />
              Call
              <span className={styles.srOnly}> {phone.display}</span>
            </a>
          </div>
          {search}
        </div>
      </div>
      <svg
        className={styles.wave}
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 24C360 30 1000 12 1440 6V28H0Z" />
      </svg>
    </section>
  )
}
/* ---------- Grey band that holds the sidebar + product grid ---------- */
export function CategoryBody({ children }: { children: ReactNode }) {
  return (
    <div className={styles.body}>
      <div className={styles.container}>{children}</div>
    </div>
  )
}

/* ---------- Optional rich text from Payload ---------- */
export function CategoryContent({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className={styles.content} aria-label={label}>
      <div className={styles.container}>{children}</div>
    </section>
  )
}
