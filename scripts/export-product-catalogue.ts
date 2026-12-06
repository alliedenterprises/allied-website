/**
 * Exports the LOCAL product catalogue as seed data for the one-time production migration
 * src/migrations/*_seed_product_catalogue.ts: all product categories, the published products, and the photos and
 * datasheets those products use (downloaded from the local Cloudinary folder).
 *
 *   npm run payload -- run scripts/export-product-catalogue.ts ["<media file name to leave out>" ...]
 *
 * Reads the local database (.env) and Cloudinary only; writes src/migrations/seed-data/product-catalogue/.
 * Files are renamed after their product (zkteco-horus-h1.png, zkteco-horus-h1-datasheet.pdf), because the name
 * becomes the public URL and the download name. A left-out datasheet is simply not linked; a photo cannot be left
 * out (every product needs one).
 */
import config from '@payload-config'
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'

import { deliveryUrlFor } from '@/lib/cloudinaryStorage'
import {
  PRODUCT_CATALOGUE_DIR,
  type SeedCatalogue,
  type SeedCategory,
  type SeedFile,
  type SeedProduct,
} from '@/migrations/seed-data/productCatalogue'
import type { Media } from '@/payload-types'

/** Array rows keep their content; their IDs are left for the target database to create. */
function withoutRowIds<T extends { id?: string | null }>(
  rows: T[] | null | undefined,
): Omit<T, 'id'>[] | null {
  return rows ? rows.map(({ id: _id, ...row }) => row) : null
}

function idOf(value: number | { id: number } | null | undefined): number | null {
  return value && typeof value === 'object' ? value.id : (value ?? null)
}

const leaveOut = new Set(process.argv.slice(2))
const payload = await getPayload({ config })

const categories = (
  await payload.find({
    collection: 'product-categories',
    depth: 0,
    pagination: false,
    sort: ['order', 'name'],
  })
).docs
const products = (
  await payload.find({
    collection: 'products',
    depth: 0,
    draft: false,
    pagination: false,
    sort: ['order', 'name'],
    where: { _status: { equals: 'published' } },
  })
).docs

const categorySlug = new Map(categories.map((c) => [c.id, c.slug]))
const slugOf = (id: number | null, product: string): string | null => {
  if (id === null) return null
  const slug = categorySlug.get(id)
  if (!slug) throw new Error(`Product ${product} refers to category ${id}, which does not exist.`)
  return slug
}

const filesDir = path.join(PRODUCT_CATALOGUE_DIR, 'files')
fs.rmSync(PRODUCT_CATALOGUE_DIR, { recursive: true, force: true })
fs.mkdirSync(filesDir, { recursive: true })

const files: SeedFile[] = []
const exportedFileName = new Map<number, string>()
const leftOut: string[] = []

/** Downloads one media file under a name based on the product; returns null if it is left out. */
async function exportFile(mediaId: number, baseName: string): Promise<string | null> {
  const known = exportedFileName.get(mediaId)
  if (known) return known
  const media: Media = await payload.findByID({ collection: 'media', id: mediaId, depth: 0 })
  if (!media.filename) throw new Error(`Media ${mediaId} has no file.`)
  if (leaveOut.has(media.filename)) {
    leftOut.push(media.filename)
    return null
  }
  const name = `${baseName}${path.extname(media.filename).toLowerCase()}`
  if (files.some((f) => f.name === name)) throw new Error(`Two files would be named ${name}.`)
  const response = await fetch(deliveryUrlFor(media.filename))
  if (!response.ok) {
    throw new Error(
      `Could not download ${media.filename} from Cloudinary (HTTP ${response.status}).`,
    )
  }
  const data = Buffer.from(await response.arrayBuffer())
  if (media.filesize && data.length !== media.filesize) {
    throw new Error(
      `${media.filename}: downloaded ${data.length} bytes, expected ${media.filesize}.`,
    )
  }
  fs.writeFileSync(path.join(filesDir, name), data)
  files.push({ name, alt: media.alt })
  exportedFileName.set(mediaId, name)
  console.info(`  ${media.filename} -> files/${name} (${Math.round(data.length / 1024)} KB)`)
  return name
}

const seedCategories: SeedCategory[] = categories.map(
  ({ id: _id, createdAt: _c, updatedAt: _u, parent, banners, relatedLinks, ...category }) => ({
    ...category,
    parent: slugOf(idOf(parent), category.slug),
    banners: withoutRowIds(banners),
    relatedLinks: withoutRowIds(relatedLinks),
  }),
)

console.info('Files:')
const seedProducts: SeedProduct[] = []
for (const product of products) {
  const {
    id: _id,
    createdAt: _c,
    updatedAt: _u,
    _status,
    category,
    subcategory,
    image,
    datasheet,
    keyFeatures,
    specifications,
    ...fields
  } = product
  const imageId = idOf(image)
  if (imageId === null) throw new Error(`Product ${product.slug} has no photo.`)
  const imageName = await exportFile(imageId, product.slug)
  if (!imageName)
    throw new Error(`The photo of ${product.slug} cannot be left out: it is required.`)
  const datasheetId = idOf(datasheet)
  seedProducts.push({
    ...fields,
    category: slugOf(idOf(category), product.slug)!,
    subcategory: slugOf(idOf(subcategory), product.slug),
    image: imageName,
    datasheet:
      datasheetId === null ? null : await exportFile(datasheetId, `${product.slug}-datasheet`),
    keyFeatures: withoutRowIds(keyFeatures),
    specifications: withoutRowIds(specifications),
  })
}

const unknown = [...leaveOut].filter((name) => !leftOut.includes(name))
if (unknown.length) throw new Error(`Not used by any published product: ${unknown.join(', ')}`)

const catalogue: SeedCatalogue = {
  exportedAt: new Date().toISOString(),
  files,
  categories: seedCategories,
  products: seedProducts,
}
fs.writeFileSync(
  path.join(PRODUCT_CATALOGUE_DIR, 'catalogue.json'),
  `${JSON.stringify(catalogue, null, 2)}\n`,
)

console.info(
  `Exported ${seedCategories.length} categories, ${seedProducts.length} published products and ${files.length} files` +
    ` to ${path.relative(process.cwd(), PRODUCT_CATALOGUE_DIR)}.`,
)
if (leftOut.length) console.info(`Left out (not linked in production): ${leftOut.join(', ')}`)
process.exit(0)
