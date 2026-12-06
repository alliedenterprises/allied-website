import { HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { revalidatePath } from 'next/cache'
import type { TextField } from 'payload'

/** Lowercase URL slug (letters, numbers, single hyphens). Changing a published slug changes its URL. */
export function slugField(description: string): TextField {
  return {
    name: 'slug',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: { position: 'sidebar', description },
    validate: (value: string | null | undefined) =>
      !value || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
        ? true
        : 'Use lowercase letters, numbers and single hyphens only.',
  }
}

/**
 * Rich text for long descriptions shown on public pages. The page already has its H1, so headings start
 * at H2; uploads, relationships and blocks are left out because the public renderer does not support them.
 */
export const contentEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(
      (f) => !['heading', 'upload', 'relationship', 'blocks', 'inlineBlocks'].includes(f.key),
    ),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
  ],
})

/**
 * Refreshes the cached public product pages (everything under /products/) and the sitemap.
 * With `includeLayout`, also every page's header, which lists the product categories in its menu.
 */
export function revalidateProductPages({ includeLayout = false } = {}) {
  try {
    if (includeLayout) revalidatePath('/', 'layout')
    revalidatePath('/products', 'layout')
    revalidatePath('/sitemap.xml')
  } catch {
    // revalidatePath only works inside the Next server (not in `payload` CLI scripts such as seeding)
  }
}
