import Image from 'next/image'
import Link from 'next/link'

import styles from './ProductCard.module.css'

/** Plain data for one card (serialisable, so the client-side category filter can render it too). */
export type ProductCardData = {
  id: number
  title: string
  model?: string | null
  href: string
  orderHref: string
  image: { url: string; width: number; height: number; alt: string }
  subcategoryId: number | null
  /** "Detailed" cards: label on the photo and a short line under the title */
  badge?: string | null
  tags?: string | null
}

type ProductCardProps = {
  product: ProductCardData
  /** Cards in the first visible row load eagerly (above the fold) */
  eager?: boolean
  headingLevel?: 'h2' | 'h3'
  /** compact: centred name + model, stacked buttons. detailed: label, left-aligned title and tags, buttons side by side */
  variant?: 'compact' | 'detailed'
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

/** Product card: photo on a plate, name, model or details, "View Details" and a WhatsApp order/enquiry link. */
export function ProductCard({
  product,
  eager = false,
  headingLevel: Heading = 'h3',
  variant = 'compact',
}: ProductCardProps) {
  const detailed = variant === 'detailed'
  return (
    <article className={`${styles.card} ${detailed ? styles.detailed : ''}`}>
      <Link href={product.href} className={styles.media} tabIndex={-1} aria-hidden="true">
        <Image
          src={product.image.url}
          alt=""
          width={product.image.width}
          height={product.image.height}
          sizes={
            detailed
              ? '(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 300px'
              : '(max-width: 639px) 46vw, (max-width: 1023px) 31vw, 300px'
          }
          loading={eager ? 'eager' : 'lazy'}
          className={styles.image}
        />
        {detailed && product.badge && <span className={styles.badge}>{product.badge}</span>}
      </Link>
      <div className={styles.body}>
        <Heading className={styles.title}>
          <Link href={product.href} className={styles.titleLink}>
            {product.title}
          </Link>
        </Heading>
        {detailed
          ? (product.tags || product.model) && (
              <p className={styles.tags}>{product.tags || product.model}</p>
            )
          : product.model && <p className={styles.model}>{product.model}</p>}
        <div className={styles.actions}>
          <Link href={product.href} className={styles.details}>
            View Details
            <span className={styles.srOnly}>: {product.title}</span>
            <ArrowIcon />
          </Link>
          <a
            href={product.orderHref}
            className={styles.order}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon />
            {detailed ? 'Enquire' : 'Order Now'}
            <span className={styles.srOnly}>
              : {product.title} on WhatsApp (opens in a new tab)
            </span>
          </a>
        </div>
      </div>
    </article>
  )
}

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.4A11.8 11.8 0 0 0 20.4 3.6z" />
    </svg>
  )
}
