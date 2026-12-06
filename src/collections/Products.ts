import type { CollectionConfig } from 'payload'

import { contentEditor, revalidateProductPages, slugField } from './shared'

/**
 * Products. Public URL: /products/<main category slug>/<product slug>/
 * Only published products appear on the website and in the sitemap (drafts are enabled).
 */
export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'model', 'category', 'subcategory', '_status', 'updatedAt'],
    group: 'Products',
    description:
      'Only published products appear on the website. The URL is /products/<category>/<slug>/, so changing the ' +
      'slug or main category of a published product changes its URL (indexed by Google): ask before doing so.',
  },
  versions: { drafts: true },
  access: {
    // Signed-in editors see everything; the public (website, REST API) sees published products only.
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  hooks: {
    afterChange: [
      ({ doc, req }) => {
        if (!req.context?.disableRevalidate) revalidateProductPages()
        return doc
      },
    ],
    afterDelete: [
      ({ doc, req }) => {
        if (!req.context?.disableRevalidate) revalidateProductPages()
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
              admin: {
                description: 'Page heading, e.g. "ZKTeco F18 Fingerprint Access Control Terminal".',
              },
            },
            {
              name: 'cardTitle',
              type: 'text',
              admin: {
                description:
                  'Optional shorter name for product cards, e.g. "F18 Fingerprint Terminal". Defaults to the name.',
              },
            },
            {
              name: 'model',
              type: 'text',
              admin: {
                description:
                  'Model as printed on the datasheet, e.g. "ZKTeco F18". Shown under the name.',
              },
            },
            {
              name: 'brand',
              type: 'text',
              defaultValue: 'ZKTeco',
              admin: {
                description:
                  'Manufacturer, e.g. "ZKTeco". Shown beside the model and given to Google as the product brand. ' +
                  'Leave empty if unknown.',
              },
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              required: true,
              maxLength: 300,
              admin: {
                description:
                  'One or two plain sentences about the product. Used for Google when the meta description ' +
                  '(sidebar, "Search engine") is empty.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'cardBadge',
                  type: 'text',
                  maxLength: 20,
                  admin: {
                    width: '40%',
                    description:
                      'Optional label on the photo in "Detailed" category pages, e.g. "New" or "Double Lane". Only true labels.',
                  },
                },
                {
                  name: 'cardTags',
                  type: 'text',
                  maxLength: 80,
                  admin: {
                    width: '60%',
                    description:
                      'Optional short line under the card title, e.g. "Stainless steel · Bi-directional · IP65".',
                  },
                },
              ],
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              required: true,
              admin: {
                description:
                  'Main product photo, ideally on a white background. Its alt text is read by screen readers.',
              },
            },
            {
              name: 'imageCaption',
              type: 'text',
              admin: { description: 'Optional caption under the photo on the product page.' },
            },
            {
              name: 'availability',
              type: 'text',
              admin: {
                description:
                  'Optional badge, e.g. "Available in Doha, Qatar". Only state what is true today; leave empty if unsure.',
              },
            },
            {
              name: 'keyFeatures',
              type: 'array',
              labels: { singular: 'Key feature', plural: 'Key features' },
              admin: { description: 'Short bullet points shown beside the photo (about 4–8).' },
              fields: [{ name: 'feature', type: 'text', required: true }],
            },
          ],
        },
        {
          label: 'Technical specifications',
          fields: [
            {
              name: 'specifications',
              type: 'array',
              labels: { singular: 'Specification', plural: 'Specifications' },
              admin: {
                description:
                  'From the official datasheet only, e.g. "Fingerprint capacity" / "3,000 templates".',
              },
              fields: [
                { name: 'label', type: 'text', required: true, admin: { width: '40%' } },
                { name: 'value', type: 'text', required: true, admin: { width: '60%' } },
              ],
            },
            {
              name: 'datasheet',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Optional PDF datasheet, offered as a download.' },
            },
          ],
        },
        {
          label: 'Product description',
          fields: [
            {
              name: 'description',
              type: 'richText',
              editor: contentEditor,
              admin: {
                description:
                  'Detailed description shown at the bottom of the product page (H2/H3 headings, paragraphs, lists). Write original text; do not copy other websites.',
              },
            },
          ],
        },
      ],
    },
    slugField('URL part, e.g. "zkteco-f18".'),
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'product-categories',
      required: true,
      admin: { position: 'sidebar', description: 'Main category (header menu).' },
      filterOptions: { parent: { exists: false } },
    },
    {
      name: 'subcategory',
      type: 'relationship',
      relationTo: 'product-categories',
      admin: {
        position: 'sidebar',
        description: 'Optional: a sub-category of the main category above (sidebar filter).',
      },
      filterOptions: ({ siblingData }) => {
        const category = (siblingData as { category?: number | { id: number } | null } | undefined)
          ?.category
        const id = category && typeof category === 'object' ? category.id : category
        return id ? { parent: { equals: id } } : { parent: { exists: true } }
      },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: 'Lower numbers are listed first within a category.',
      },
    },
    {
      type: 'collapsible',
      label: 'Search engine (optional)',
      admin: { position: 'sidebar', initCollapsed: true },
      fields: [
        {
          name: 'metaTitle',
          type: 'text',
          maxLength: 70,
          admin: { description: 'Defaults to "<name> in Qatar | Allied Enterprises".' },
        },
        {
          name: 'metaDescription',
          type: 'textarea',
          maxLength: 170,
          admin: {
            description:
              'The snippet Google shows under the title, about 150–160 characters. Mention the product and Qatar ' +
              'naturally. Defaults to the short description.',
          },
        },
      ],
    },
  ],
}
