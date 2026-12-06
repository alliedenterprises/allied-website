import type { MetadataRoute } from 'next'

import { company } from '@/content/company'
import { categoryPath, getMainCategories, getPublishedProducts } from '@/lib/products'

// Saving a product revalidates the sitemap (src/collections/Products.ts); hourly refresh as a fallback.
export const revalidate = 3600

// Live, canonical pages only: add each new page here, with its trailing slash.
const paths = [
  '/',
  '/about-us/',
  '/contact-us/',
  '/zkteco-qatar/',
  '/products/',
  '/time-management/',
  '/it-infrastructure-qatar/',
  '/applications/',
  '/solutions/',
  '/time-attendance-system-qatar/',
  '/access-control-system-qatar/',
  '/hrms-payroll-management-qatar/',
  '/payroll-integration-qatar/',
  '/structured-cabling-data-voice-qatar/',
  '/audio-video-intercom-qatar/',
  '/fiber-optic-testing-otdl-olts-qatar/',
  '/public-address-system-qatar/',
  '/pabx-system-qatar/',
  '/zkteco-qatar-gate-barrier-system/',
  '/biotime-time-attendance-system-qatar/',
  '/sunbirdtime-time-management-system-qatar/',
  '/digital-minimalist-wallet/',
  '/business-process-management/',
  '/wialon-plaftform-for-gps-tracking/',
  '/restaurant-management-software-qatar/',
  '/document-management-scanning-qatar/',
  '/queue-management-qatar/',
  '/enterprise-resource-planning-qatar/',
  '/business-intelligence-qatar/',
  '/geographical-information-systems-qatar/',
  '/school-management-software-qatar/',
  '/asset-management-solution-qatar/',
  '/rfid-barcode-nfc-solutions-qatar/',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = paths.map((path) => ({ url: `${company.domain}${path}` }))

  // Main category pages and published products (drafts are filtered out in getPublishedProducts).
  // If the database is unreachable the fixed pages are still served; the next revalidation adds the rest.
  let catalogue: MetadataRoute.Sitemap = []
  try {
    const [categories, products] = await Promise.all([getMainCategories(), getPublishedProducts()])
    catalogue = [
      ...categories.map((c) => ({
        url: `${company.domain}${categoryPath(c)}`,
        lastModified: c.updatedAt,
      })),
      ...products.map((p) => ({ url: `${company.domain}${p.href}`, lastModified: p.updatedAt })),
    ]
  } catch (error) {
    console.error('sitemap: could not load product categories/products', error)
  }

  return [...pages, ...catalogue]
}
