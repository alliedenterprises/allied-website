import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import fs from 'fs'
import path from 'path'

import { PRODUCT_CATALOGUE_DIR, type SeedCatalogue } from './seed-data/productCatalogue'

/*
 * One-time data seed: copies the product catalogue exported from the local database
 * (scripts/export-product-catalogue.ts) into production. Like every migration it runs once per database, inside
 * one transaction, after the deploy workflow's verified backup; later deploys skip it.
 *
 * Existing production data always wins: a category or product whose slug already exists, or a file whose name
 * already exists, is kept as it is, and the seeded products link to it.
 */

// Collection hooks would try to revalidate Next.js pages, which do not exist in the migration CLI.
const context = { disableRevalidate: true }

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const catalogue = JSON.parse(
    fs.readFileSync(path.join(PRODUCT_CATALOGUE_DIR, 'catalogue.json'), 'utf8'),
  ) as SeedCatalogue
  const log = (message: string) => payload.logger.info(`seed_product_catalogue: ${message}`)
  const created = { files: 0, categories: 0, products: 0 }

  const existingId = async (
    collection: 'media' | 'product-categories' | 'products',
    field: 'filename' | 'slug',
    value: string,
  ): Promise<number | null> => {
    const { docs } = await payload.find({
      collection,
      where: { [field]: { equals: value } },
      limit: 1,
      depth: 0,
      pagination: false,
      req,
    })
    return docs[0]?.id ?? null
  }

  // Files first: products need their IDs. Uploading stores them in production Cloudinary.
  const fileIds = new Map<string, number>()
  for (const file of catalogue.files) {
    let id = await existingId('media', 'filename', file.name)
    if (id !== null) {
      log(`file ${file.name} already exists, kept`)
    } else {
      const doc = await payload.create({
        collection: 'media',
        data: { alt: file.alt },
        filePath: path.join(PRODUCT_CATALOGUE_DIR, 'files', file.name),
        depth: 0,
        req,
        context,
      })
      id = doc.id
      created.files++
    }
    fileIds.set(file.name, id)
  }
  const fileId = (name: string): number => {
    const id = fileIds.get(name)
    if (id === undefined) throw new Error(`Seed data refers to missing file ${name}.`)
    return id
  }

  // Main categories before sub-categories, so every parent exists first.
  const categoryIds = new Map<string, number>()
  const categories = [...catalogue.categories].sort(
    (a, b) => Number(a.parent !== null) - Number(b.parent !== null),
  )
  const categoryId = (slug: string): number => {
    const id = categoryIds.get(slug)
    if (id === undefined) throw new Error(`Seed data refers to missing category ${slug}.`)
    return id
  }
  for (const { parent, ...category } of categories) {
    let id = await existingId('product-categories', 'slug', category.slug)
    if (id !== null) {
      log(`category ${category.slug} already exists, kept`)
    } else {
      const doc = await payload.create({
        collection: 'product-categories',
        data: { ...category, parent: parent === null ? null : categoryId(parent) },
        depth: 0,
        req,
        context,
      })
      id = doc.id
      created.categories++
    }
    categoryIds.set(category.slug, id)
  }

  for (const { category, subcategory, image, datasheet, ...product } of catalogue.products) {
    if ((await existingId('products', 'slug', product.slug)) !== null) {
      log(`product ${product.slug} already exists, kept`)
      continue
    }
    await payload.create({
      collection: 'products',
      data: {
        ...product,
        category: categoryId(category),
        subcategory: subcategory === null ? null : categoryId(subcategory),
        image: fileId(image),
        datasheet: datasheet === null ? null : fileId(datasheet),
        _status: 'published',
      },
      draft: false,
      depth: 0,
      req,
      context,
    })
    created.products++
  }

  log(
    `created ${created.files} files, ${created.categories} categories and ${created.products} published products`,
  )
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Removing data could delete edits made in the admin since the seed. Delete products by hand if needed,
  // or restore the backup taken before this migration ran.
  payload.logger.info('seed_product_catalogue: data seed, nothing is removed on migrate:down')
}
