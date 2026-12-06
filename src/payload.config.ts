import { postgresAdapter } from '@payloadcms/db-postgres'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { ProductCategories } from './collections/ProductCategories'
import { Products } from './collections/Products'
import { cloudinaryAdapter } from './lib/cloudinaryStorage'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

// Next.js builds must be able to compile the standalone artifact without production credentials.
// At runtime (including Payload CLI migrations), fail early with a useful message instead of
// starting with an empty secret or an unusable database connection string.
const isNextProductionBuild = process.env.NEXT_PHASE === 'phase-production-build'
const payloadSecret = process.env.PAYLOAD_SECRET || ''
const databaseURL = process.env.DATABASE_URL || ''

if (!isNextProductionBuild) {
  if (
    payloadSecret.trim().length < 32 ||
    payloadSecret === 'YOUR_SECRET_HERE' ||
    payloadSecret.toLowerCase().startsWith('replace_')
  ) {
    throw new Error('PAYLOAD_SECRET must be set to a private random value of at least 32 characters.')
  }

  let parsedDatabaseURL: URL
  try {
    parsedDatabaseURL = new URL(databaseURL)
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.')
  }

  if (!['postgres:', 'postgresql:'].includes(parsedDatabaseURL.protocol)) {
    throw new Error('DATABASE_URL must use the postgres:// or postgresql:// scheme.')
  }
  if (
    !parsedDatabaseURL.hostname ||
    !parsedDatabaseURL.username ||
    !parsedDatabaseURL.password ||
    parsedDatabaseURL.pathname.length < 2
  ) {
    throw new Error('DATABASE_URL must include a host, username, password, and database name.')
  }

  if (
    process.env.NODE_ENV === 'production' &&
    ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].some(
      (name) =>
        !process.env[name]?.trim() ||
        process.env[name]?.startsWith('YOUR_') ||
        process.env[name]?.toLowerCase().startsWith('replace_'),
    )
  ) {
    throw new Error(
      'Production Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.',
    )
  }
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Users, Media, ProductCategories, Products],
  editor: lexicalEditor(),
  secret: payloadSecret,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: databaseURL,
    },
  }),
  sharp,
  plugins: [
    // Uploads are stored in Cloudinary, not on the server's disk (see src/lib/cloudinaryStorage.ts).
    // Files are still served from /api/media/file/<filename> on our own domain.
    cloudStoragePlugin({
      collections: { media: { adapter: cloudinaryAdapter(), disableLocalStorage: true } },
    }),
  ],
})
