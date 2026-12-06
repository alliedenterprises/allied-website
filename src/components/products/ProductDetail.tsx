import Image from 'next/image'
import Link from 'next/link'

import type { PublicProduct } from '@/lib/products'
import { ProductCard, WhatsAppIcon, type ProductCardData } from './ProductCard'
import { RichTextContent, hasRichText } from './RichTextContent'
import styles from './ProductDetail.module.css'

type ProductDetailProps = {
  product: PublicProduct
  orderHref: string
  contact: { label: string; href: string }
  phone: { display: string; href: string }
  related: ProductCardData[]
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

/**
 * Product page body, laid out in one 1104px column:
 * 1. photo (with caption) beside the summary: category badge, H1, model, availability, key features, enquiry buttons
 * 2. technical specifications table
 * 3. detailed rich-text product description
 * 4. more products from the same category (internal links)
 */
export function ProductDetail({ product, orderHref, contact, phone, related }: ProductDetailProps) {
  const features = product.keyFeatures ?? []
  const specs = product.specifications ?? []
  const datasheetUrl = product.datasheet?.url
  const categoryName = product.subcategory?.name ?? product.category.name

  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="page-heading">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <figure className={styles.figure}>
            <div className={styles.media}>
              <Image
                src={product.image.url ?? ''}
                alt={product.image.alt}
                width={product.image.width ?? 800}
                height={product.image.height ?? 600}
                sizes="(max-width: 1023px) calc(100vw - 32px), 528px"
                preload
                loading="eager"
                className={styles.image}
              />
            </div>
            {product.imageCaption && (
              <figcaption className={styles.caption}>{product.imageCaption}</figcaption>
            )}
          </figure>

          <div className={styles.summary}>
            <p className={styles.badge}>{categoryName}</p>
            <h1 id="page-heading" className={styles.heading}>
              {product.name}
            </h1>
            {(product.brand || product.model) && (
              <p className={styles.model}>
                {product.brand && (
                  <span>
                    Brand: <strong>{product.brand}</strong>
                  </span>
                )}
                {product.model && (
                  <span>
                    Model: <strong>{product.model}</strong>
                  </span>
                )}
              </p>
            )}
            {product.availability && (
              <p className={styles.availability}>
                <svg {...iconProps}>
                  <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
                  <path d="m3 8 9 5 9-5M12 13v8" />
                </svg>
                {product.availability}
              </p>
            )}

            {features.length > 0 && (
              <>
                <h2 className={styles.featuresHeading}>Key Features</h2>
                <ul className={styles.featureList}>
                  {features.map((f) => (
                    <li key={f.id ?? f.feature}>{f.feature}</li>
                  ))}
                </ul>
              </>
            )}

            <div className={styles.actions}>
              <a
                href={orderHref}
                className={styles.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon />
                Enquire on WhatsApp
                <span className={styles.srOnly}> (opens in a new tab)</span>
              </a>
              <Link href={contact.href} className={styles.secondary}>
                {contact.label}
              </Link>
              <a href={phone.href} className={`${styles.secondary} ${styles.call}`}>
                <svg {...iconProps}>
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                </svg>
                Call
                <span className={styles.srOnly}> {phone.display}</span>
              </a>
            </div>

            <p className={styles.note}>
              <svg {...iconProps}>
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>
                Supply, installation and support from Doha, Qatar
                {datasheetUrl && (
                  <>
                    {' · '}
                    <a
                      href={datasheetUrl}
                      className={styles.datasheet}
                      target="_blank"
                      rel="noopener"
                    >
                      Download datasheet (PDF)
                      <span className={styles.srOnly}> for {product.name}, opens in a new tab</span>
                    </a>
                  </>
                )}
              </span>
            </p>
          </div>
        </div>
      </section>

      {specs.length > 0 && (
        <section className={styles.section} aria-labelledby="specs-heading">
          <div className={styles.container}>
            <h2 id="specs-heading" className={styles.sectionHeading}>
              Technical Specifications
            </h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <caption className={styles.srOnly}>{product.name} technical specifications</caption>
                <tbody>
                  {specs.map((spec) => (
                    <tr key={spec.id ?? spec.label}>
                      <th scope="row">{spec.label}</th>
                      <td>{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {hasRichText(product.description) && (
        <section className={styles.section} aria-labelledby="description-heading">
          <div className={styles.container}>
            <h2 id="description-heading" className={styles.sectionHeading}>
              Product Description
            </h2>
            <RichTextContent data={product.description} variant="product" />
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className={styles.section} aria-labelledby="related-products-heading">
          <div className={styles.container}>
            <div className={styles.relatedHead}>
              <h2 id="related-products-heading" className={styles.sectionHeading}>
                More {product.category.name}
              </h2>
              <Link href={`/products/${product.category.slug}/`} className={styles.viewAll}>
                View all <span aria-hidden="true">→</span>
              </Link>
            </div>
            <ul className={styles.relatedGrid}>
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  )
}
