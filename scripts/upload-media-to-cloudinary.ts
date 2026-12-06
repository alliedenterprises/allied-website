/**
 * One-off: copies files that were uploaded before Cloudinary storage was added (kept on disk in ./media)
 * to Cloudinary, under the same IDs the storage adapter uses, so existing Media documents keep working.
 *
 * Run from the project root (reads .env for the database and Cloudinary settings):
 *   npm run payload run scripts/upload-media-to-cloudinary.ts
 *
 * For production files, set CLOUDINARY_FOLDER=allied-website/media first (the default outside production is the
 * dev folder). Safe to run again: each file overwrites the copy already stored under the same ID.
 */
import fs from 'fs/promises'
import path from 'path'
import { getPayload } from 'payload'

import config from '../src/payload.config'
import { cloudinaryFolder, uploadToCloudinary } from '../src/lib/cloudinaryStorage'

const LOCAL_DIR = path.resolve(process.cwd(), 'media')

const payload = await getPayload({ config })
const { docs } = await payload.find({
  collection: 'media',
  depth: 0,
  pagination: false,
  overrideAccess: true,
})

console.log(
  `${docs.length} media documents; uploading to Cloudinary folder "${cloudinaryFolder()}"`,
)

let uploaded = 0
const missing: string[] = []
const failed: string[] = []

for (const doc of docs) {
  if (!doc.filename) continue
  const localPath = path.join(LOCAL_DIR, doc.filename)
  let buffer: Buffer
  try {
    buffer = await fs.readFile(localPath)
  } catch {
    missing.push(doc.filename)
    continue
  }
  try {
    // no collection prefix is configured, so the storage path is the filename itself
    await uploadToCloudinary({ storageFilePath: doc.filename, buffer })
    uploaded++
    console.log(`  uploaded ${doc.filename}`)
  } catch (error) {
    failed.push(doc.filename)
    console.error(`  FAILED ${doc.filename}:`, error)
  }
}

console.log(
  `Done: ${uploaded} uploaded, ${missing.length} missing on disk, ${failed.length} failed.`,
)
if (missing.length) console.log(`Missing in ${LOCAL_DIR}:\n  ${missing.join('\n  ')}`)
process.exit(failed.length ? 1 : 0)
