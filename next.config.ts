import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import fs from 'fs'
import { createRequire } from 'module'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

/*
 * The EC2 migration runner (scripts/production-migrate.mjs) runs node_modules/payload/bin.js from the
 * standalone artifact. The Next server never imports the CLI, so Next's tracer does not follow it:
 * bin.js loads tsx, tsx loads src/payload.config.ts, and that loads the db adapter, editor, storage
 * plugin, their dependencies and `next/cache` (src/collections/shared.ts). Listing single packages by
 * hand failed one missing module at a time (croner, payload/dist, resolve-pkg-maps), so the whole
 * tree is worked out at build time instead.
 */

/** `next/*` modules imported by the files the workflow copies for the CLI (src/payload.config.ts and its imports). */
const NEXT_IMPORTS_LOADED_BY_PAYLOAD_CLI = ['next/cache']

/**
 * One glob per installed package the CLI can load: every production dependency in package.json and,
 * resolved the way Node does (nested node_modules first, then the parent folders), their dependencies,
 * optional and peer dependencies that are installed. `next` itself is not walked (176 MB): the server
 * trace already copies most of it, and nextEntryPointIncludes adds the rest the CLI needs.
 */
function payloadCliPackageIncludes(): string[] {
  const projectPkg = JSON.parse(fs.readFileSync(path.join(dirname, 'package.json'), 'utf8')) as {
    dependencies?: Record<string, string>
  }
  const skip = new Set(['next'])
  const found = new Set<string>()
  const queue: [name: string, fromDir: string][] = Object.keys(projectPkg.dependencies ?? {}).map(
    (name) => [name, dirname],
  )

  const resolvePackageDir = (name: string, fromDir: string): string | null => {
    for (let dir = fromDir; ; dir = path.dirname(dir)) {
      const candidate = path.join(dir, 'node_modules', name)
      if (fs.existsSync(path.join(candidate, 'package.json'))) return candidate
      if (dir === dirname || path.dirname(dir) === dir) return null
    }
  }

  while (queue.length) {
    const [name, fromDir] = queue.pop()!
    if (skip.has(name)) continue
    // not installed: an optional binary for another platform, or an optional peer nothing uses
    const dir = resolvePackageDir(name, fromDir)
    if (!dir || found.has(dir)) continue
    found.add(dir)
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')) as Record<
      string,
      Record<string, string> | undefined
    >
    for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const dep of Object.keys(pkg[field] ?? {})) queue.push([dep, dir])
    }
  }

  // one glob per package; a package nested inside another found package is covered by the outer glob
  const dirs = [...found]
  return dirs
    .filter((dir) => !dirs.some((other) => dir.startsWith(other + path.sep)))
    .map((dir) => `./${path.relative(dirname, dir).split(path.sep).join('/')}/**/*`)
    .sort()
}

/** The files `next/*` entry points load, traced with the copy of @vercel/nft that Next itself uses for standalone output. */
async function nextEntryPointIncludes(specifiers: string[]): Promise<string[]> {
  const require = createRequire(import.meta.url)
  const { nodeFileTrace } = require('next/dist/compiled/@vercel/nft') as {
    nodeFileTrace: (
      files: string[],
      options: { base: string },
    ) => Promise<{ fileList: Set<string> }>
  }
  const { fileList } = await nodeFileTrace(
    specifiers.map((specifier) => require.resolve(specifier)),
    { base: dirname },
  )
  return [...fileList]
    .filter((file) => fs.statSync(path.join(dirname, file)).isFile())
    .map(
      (file) =>
        `./${file
          .split(path.sep)
          .join('/')
          .replace(/[[\]{}()*?!]/g, '\\$&')}`,
    )
}

// Vercel deployments (previews) must never be indexed; production runs on the EC2 server.
// Set ALLOW_INDEXING=true if production is ever hosted on Vercel. Matches src/app/robots.ts.
const blockIndexing = process.env.VERCEL === '1' && process.env.ALLOW_INDEXING !== 'true'

const nextConfig: NextConfig = {
  output: 'standalone',
  // The standalone build copies sharp's .node binary but not the libvips DLLs it loads on Windows.
  // Without them sharp fails to load and next/image silently serves every image at full size
  // (found 2026-11-12: a 1100px logo was sent for a 190px slot). On Linux this glob matches nothing.
  outputFileTracingIncludes: {
    '/*': ['./node_modules/@img/sharp-win32-x64/lib/*'],
    // Production builds also add the Payload CLI's files for the EC2 migration runner (see the default export).
  },
  // every old WordPress URL ends in a slash; they must keep their exact paths
  trailingSlash: true,
  experimental: {
    // branded 404 for unmatched URLs (src/app/global-not-found.tsx): the app has two root layouts
    // (public site and Payload admin), so a normal root not-found page cannot be used
    globalNotFound: true,
    // Payload's admin drawers (upload "Create new" / "Choose from existing") run as Server Actions. IIS forwards
    // requests to Node without the public Host, so Next's origin check rejected them (500, drawer stuck loading;
    // found 2026-12-07). Allow only our own domain: the CSRF check still blocks every other origin.
    serverActions: {
      allowedOrigins: ['alliedeprs.com', 'www.alliedeprs.com'],
    },
  },
  async headers() {
    return blockIndexing
      ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
      : []
  },
  // Old WordPress URLs that will not be rebuilt, sent straight to the closest new page (permanent, one hop).
  // These appear as Google sitelinks under the brand search (checked 2026-11-10), so they must not 404.
  // Approved by the owner 2026-11-10. Never remove a redirect; record every change in docs/url-inventory.md.
  // (/products/ → /zkteco-qatar/ was removed on 2026-11-30 with the owner's approval: /products/ is now
  // rebuilt as the product catalogue, so the old URL serves 200 at its own path.)
  async redirects() {
    return [
      { source: '/vision/', destination: '/about-us/', permanent: true },
      { source: '/team-allied/', destination: '/about-us/', permanent: true },
      // WordPress shortlink of the old access control page; Google still lists it (search checked 2026-11-22).
      // Without this it serves the homepage with canonical `/`. Query strings pass through, so the target is
      // /access-control-system-qatar/?p=65, whose canonical is the clean URL.
      {
        source: '/',
        has: [{ type: 'query', key: 'p', value: '65' }],
        destination: '/access-control-system-qatar/',
        permanent: true,
      },
    ]
  },
  images: {
    // 75 = default for normal images; 80 = homepage banners and partner logos
    // 92 = no longer used, kept so image URLs in already-cached HTML keep working
    // (Next 16 requires every quality used by next/image to be listed here)
    qualities: [75, 80, 92],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        // site images in /public/images (logo, icons, etc.)
        pathname: '/images/**',
        search: '',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

const config = withPayload(nextConfig, { devBundleServerPackages: false })

// withPayload sends `Accept-CH`, `Critical-CH` and `Vary: Sec-CH-Prefers-Color-Scheme` on every path so the
// admin panel can open in the OS colour scheme. On the public site `Critical-CH` makes Chrome request each
// page twice on a first visit (~0.8 s on mobile in Lighthouse) for a hint nothing there reads (the site
// has its own theme script). Keep those headers on the admin panel only; everything else is unchanged.
const CLIENT_HINT_KEYS = new Set(['accept-ch', 'critical-ch', 'vary'])
const payloadHeaders = config.headers

const finalConfig = {
  ...config,
  async headers() {
    const rules = (await payloadHeaders?.()) ?? []
    return rules.flatMap((rule) => {
      const isPayloadHintRule =
        rule.source === '/:path*' && rule.headers.some((h) => h.key.toLowerCase() === 'critical-ch')
      if (!isPayloadHintRule) return [rule]
      const hints = rule.headers.filter((h) => CLIENT_HINT_KEYS.has(h.key.toLowerCase()))
      const rest = rule.headers.filter((h) => !CLIENT_HINT_KEYS.has(h.key.toLowerCase()))
      return [
        ...(rest.length ? [{ ...rule, headers: rest }] : []),
        { ...rule, source: '/admin/:path*', headers: hints },
      ]
    })
  },
} satisfies NextConfig

// The Payload CLI files are only needed in the standalone output, so they are worked out for production builds only.
export default async function configForPhase(phase: string): Promise<NextConfig> {
  if (phase !== PHASE_PRODUCTION_BUILD) return finalConfig
  return {
    ...finalConfig,
    outputFileTracingIncludes: {
      ...finalConfig.outputFileTracingIncludes,
      // Next globs includes again for every route a key matches, so attach this large list to one
      // always-dynamic route; the standalone output copies the files of all routes together.
      '/api/\\[\\.\\.\\.slug\\]': [
        ...payloadCliPackageIncludes(),
        ...(await nextEntryPointIncludes(NEXT_IMPORTS_LOADED_BY_PAYLOAD_CLI)),
      ],
    },
  }
}
