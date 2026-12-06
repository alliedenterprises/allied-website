import path from 'path'
import { fileURLToPath } from 'url'

import type { Product, ProductCategory } from '@/payload-types'

/*
 * Seed data for the migration ../<timestamp>_seed_product_catalogue.ts, written by scripts/export-product-catalogue.ts.
 * Relations are stored by slug (categories) and file name (media), not by ID: IDs differ between databases.
 *
 * This folder is not read as migrations: Payload only loads .ts/.js files directly inside src/migrations.
 * The deploy workflow copies src/migrations, including this folder, into the artifact.
 */

/** Holds catalogue.json and files/ (the photos and datasheets the products use). */
export const PRODUCT_CATALOGUE_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'product-catalogue',
)

type SystemFields = 'id' | 'createdAt' | 'updatedAt'

export type SeedFile = {
  /** File name in files/; also the file name the site serves it under (/api/media/file/<name>). */
  name: string
  alt: string
}

export type SeedCategory = Omit<ProductCategory, SystemFields | 'parent'> & {
  /** Slug of the main category, or null for a main category. */
  parent: string | null
}

export type SeedProduct = Omit<
  Product,
  SystemFields | '_status' | 'category' | 'subcategory' | 'image' | 'datasheet'
> & {
  /** Category slugs. */
  category: string
  subcategory: string | null
  /** SeedFile names. */
  image: string
  datasheet: string | null
}

export type SeedCatalogue = {
  exportedAt: string
  files: SeedFile[]
  categories: SeedCategory[]
  /** Published products only; they are created as published. */
  products: SeedProduct[]
}
