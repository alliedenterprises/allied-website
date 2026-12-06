import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'
import { getStorageFilePath } from '@payloadcms/plugin-cloud-storage/utilities'
import { v2 as cloudinary, type UploadApiOptions, type UploadApiResponse } from 'cloudinary'
import path from 'path'

/**
 * Payload storage adapter that keeps uploaded files in Cloudinary instead of on the server's disk
 * (the EC2 deploy folder is replaced on every blue-green release, so files there would be lost).
 *
 * Files are still served from our own domain at /api/media/file/<filename>: Payload checks access, then this
 * adapter fetches the file from Cloudinary. That keeps datasheet PDFs credited to alliedeprs.com in search and
 * keeps next.config.ts `images.localPatterns` unchanged.
 *
 * Env: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (server only, never NEXT_PUBLIC_).
 * CLOUDINARY_FOLDER is optional: production defaults to "allied-website/media", everything else to
 * "allied-website-dev/media", so a local upload or delete can never overwrite or remove a production file.
 */

type ResourceType = 'image' | 'raw'

/** Stored as Cloudinary images (previews in the Cloudinary console); everything else (PDFs) as raw files. */
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'])

function extensionOf(filename: string): string {
  return path.posix.extname(filename).slice(1).toLowerCase()
}

function resourceTypeOf(filename: string): ResourceType {
  return IMAGE_EXTENSIONS.has(extensionOf(filename)) ? 'image' : 'raw'
}

/** Cloudinary stores JPEGs with the format "jpg"; asking for "jpeg" would not match the stored format. */
function deliveryFormatOf(filename: string): string {
  const ext = extensionOf(filename)
  return ext === 'jpeg' ? 'jpg' : ext
}

/**
 * Payload keeps spaces, brackets etc. in filenames ("ProFace X(ZAM230)_Datasheet.pdf"), but Cloudinary public IDs
 * do not accept every character. Encode each path segment reversibly so two filenames never share an ID:
 * [A-Za-z0-9-] (and "." when allowed) stay as they are, "_" becomes "__", and every other byte becomes
 * "_" + two hex digits.
 */
function encodeSegment(segment: string, keepDots: boolean): string {
  const safe = keepDots ? /[A-Za-z0-9.-]/ : /[A-Za-z0-9-]/
  let out = ''
  for (const byte of new TextEncoder().encode(segment)) {
    const char = String.fromCharCode(byte)
    if (safe.test(char)) out += char
    else if (char === '_') out += '__'
    else out += `_${byte.toString(16).padStart(2, '0')}`
  }
  return out
}

export function cloudinaryFolder(): string {
  return (
    process.env.CLOUDINARY_FOLDER ||
    (process.env.NODE_ENV === 'production' ? 'allied-website/media' : 'allied-website-dev/media')
  )
}

/**
 * Cloudinary public ID for a storage path ("[prefix/]filename"). The whole filename, extension included, is part
 * of the ID, so "photo.png" and "photo.jpg" never share one. Raw files (PDFs) keep their dots; for images the dot
 * is encoded too, because Cloudinary would otherwise read a trailing ".ext" as a delivery format.
 */
export function publicIdFor(storageFilePath: string): string {
  const keepDots = resourceTypeOf(storageFilePath) === 'raw'
  const segments = storageFilePath
    .split('/')
    .filter(Boolean)
    .map((s) => encodeSegment(s, keepDots))
  return [cloudinaryFolder(), ...segments].join('/')
}

let configured = false

/** Configures the SDK on first use, so a build or page that never touches uploads needs no credentials. */
function client(): typeof cloudinary {
  if (!configured) {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error(
        'Cloudinary is not configured: set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.',
      )
    }
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    })
    configured = true
  }
  return cloudinary
}

/** Uploads one file (buffer or temp file) to its public ID, replacing any file already stored there. */
export async function uploadToCloudinary(args: {
  storageFilePath: string
  buffer?: Buffer
  tempFilePath?: string
}): Promise<UploadApiResponse> {
  const options: UploadApiOptions = {
    public_id: publicIdFor(args.storageFilePath),
    resource_type: resourceTypeOf(args.storageFilePath),
    overwrite: true,
    // clears Cloudinary's CDN copy when a file is replaced under the same name
    invalidate: true,
  }
  const sdk = client()
  if (args.tempFilePath) return sdk.uploader.upload(args.tempFilePath, options)
  const { buffer } = args
  if (!buffer) throw new Error(`No file data to upload for ${args.storageFilePath}`)
  return new Promise((resolve, reject) => {
    sdk.uploader
      .upload_stream(options, (error, result) => {
        if (error || !result) reject(error ?? new Error('Cloudinary upload returned no result'))
        else resolve(result)
      })
      .end(buffer)
  })
}

/** Cloudinary delivery URL of the original file at a storage path (also used by scripts/export-product-catalogue.ts). */
export function deliveryUrlFor(storageFilePath: string): string {
  const resourceType = resourceTypeOf(storageFilePath)
  return client().url(publicIdFor(storageFilePath), {
    resource_type: resourceType,
    type: 'upload',
    ...(resourceType === 'image' ? { format: deliveryFormatOf(storageFilePath) } : {}),
    secure: true,
  })
}

/** Request headers worth passing on to Cloudinary (partial downloads and conditional requests). */
const FORWARDED_REQUEST_HEADERS = ['range', 'if-none-match', 'if-modified-since']
/** Cloudinary response headers worth passing back to the browser / next/image. */
const FORWARDED_RESPONSE_HEADERS = [
  'content-length',
  'content-range',
  'accept-ranges',
  'etag',
  'last-modified',
]

export const cloudinaryAdapter =
  (): Adapter =>
  ({ collection, prefix }) => ({
    name: 'cloudinary',

    handleUpload: async ({ file, storageFilePath }) => {
      await uploadToCloudinary({
        storageFilePath,
        buffer: file.buffer,
        tempFilePath: file.tempFilePath,
      })
    },

    handleDelete: async ({ storageFilePath }) => {
      // "not found" is not an error: the file may already be gone
      await client().uploader.destroy(publicIdFor(storageFilePath), {
        resource_type: resourceTypeOf(storageFilePath),
        invalidate: true,
      })
    },

    // Serves /api/media/file/<filename> by fetching the file from Cloudinary (Payload has already checked read access).
    staticHandler: async (req, { doc, params }) => {
      try {
        const storageFilePath = await getStorageFilePath({
          clientUploadContext: params.clientUploadContext,
          collection,
          collectionPrefix: prefix,
          doc,
          filename: params.filename,
          prefixQueryParam: params.prefix,
          req,
        })
        const url = deliveryUrlFor(storageFilePath)

        // fetch() would decompress a gzipped body, making the forwarded Content-Length wrong: ask for the raw bytes
        const upstreamHeaders = new Headers({ 'accept-encoding': 'identity' })
        for (const name of FORWARDED_REQUEST_HEADERS) {
          const value = req.headers.get(name)
          if (value) upstreamHeaders.set(name, value)
        }
        const upstream = await fetch(url, { headers: upstreamHeaders })

        if (upstream.status === 404) return new Response('Not found', { status: 404 })
        if (!upstream.ok && upstream.status !== 304) {
          req.payload.logger.error(
            `Cloudinary returned ${upstream.status} for ${params.filename} (${url.split('?')[0]})`,
          )
          return new Response('File unavailable', { status: 502 })
        }

        const headers = new Headers()
        for (const name of FORWARDED_RESPONSE_HEADERS) {
          const value = upstream.headers.get(name)
          if (value) headers.set(name, value)
        }
        // compressed anyway: the length is of the compressed bytes, not of the decoded body we send on
        if (upstream.headers.get('content-encoding')) headers.delete('content-length')
        // the type recorded at upload, so a PDF is never sent as a generic binary
        const mimeType =
          doc && 'mimeType' in doc && typeof doc.mimeType === 'string' ? doc.mimeType : null
        headers.set(
          'Content-Type',
          mimeType ?? upstream.headers.get('content-type') ?? 'application/octet-stream',
        )
        headers.set('X-Content-Type-Options', 'nosniff')
        headers.set('Cache-Control', 'public, max-age=86400')

        return new Response(upstream.status === 304 ? null : upstream.body, {
          status: upstream.status,
          headers,
        })
      } catch (error) {
        req.payload.logger.error({
          err: error,
          msg: `Could not serve ${params.filename} from Cloudinary`,
        })
        return new Response('File unavailable', { status: 500 })
      }
    },
  })
