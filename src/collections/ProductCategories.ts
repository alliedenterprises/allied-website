import type { CollectionConfig, Where } from 'payload'

import { categoryIconOptions } from '@/content/productIcons'
import { contentEditor, revalidateProductPages, slugField } from './shared'

/**
 * Product categories, two levels:
 * - main categories (no parent): shown in the header "Products" menu, each with its own page /products/<slug>/
 * - sub-categories (with a parent): the filter list in the sidebar of their main category's page
 */
export const ProductCategories: CollectionConfig = {
  slug: 'product-categories',
  labels: { singular: 'Product category', plural: 'Product categories' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'parent', 'order', 'slug'],
    group: 'Products',
    description:
      'Main categories (no parent) appear in the header Products menu and have their own page. ' +
      'Sub-categories (with a parent) are the filters on that page. Do not change the slug of a live category: ' +
      'its URL and its products’ URLs are indexed by Google.',
  },
  defaultSort: 'order',
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  hooks: {
    afterChange: [
      ({ doc, req }) => {
        if (!req.context?.disableRevalidate) revalidateProductPages({ includeLayout: true })
        return doc
      },
    ],
    afterDelete: [
      ({ doc, req }) => {
        if (!req.context?.disableRevalidate) revalidateProductPages({ includeLayout: true })
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'e.g. "Biometric Devices"' },
    },
    slugField('URL part, e.g. "biometric-devices". Main category page: /products/<slug>/'),
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'product-categories',
      admin: {
        position: 'sidebar',
        description:
          'Leave empty for a main category. Pick a main category to make this a sub-category of it.',
      },
      // only main categories can be parents (two levels)
      filterOptions: ({ id }) => {
        const conditions: Where[] = [{ parent: { exists: false } }]
        if (id) conditions.push({ id: { not_equals: id } })
        return { and: conditions }
      },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      admin: {
        position: 'sidebar',
        description: 'Lower numbers are listed first (menu, sidebar, overview).',
      },
    },
    {
      name: 'icon',
      type: 'select',
      options: categoryIconOptions.map((o) => ({ label: o.label, value: o.value })),
      admin: { position: 'sidebar', description: 'Shown in the menu and the category sidebar.' },
    },
    {
      name: 'menuDescription',
      type: 'text',
      maxLength: 80,
      admin: {
        description:
          'Main categories: short line under the name in the sidebar, e.g. "Fingerprint and face terminals".',
      },
    },
    {
      name: 'layout',
      type: 'select',
      defaultValue: 'standard',
      options: [
        { label: 'Standard (compact cards)', value: 'standard' },
        {
          label: 'Detailed (larger left-aligned cards with label and tag line)',
          value: 'detailed',
        },
      ],
      admin: {
        position: 'sidebar',
        description: 'Main categories: how the products are displayed on the category page.',
        condition: (data) => !data?.parent,
      },
    },
    {
      name: 'filterHeading',
      type: 'text',
      maxLength: 40,
      admin: {
        position: 'sidebar',
        description:
          'Main categories: heading above the sub-category filter. Defaults to "Shop by category".',
        condition: (data) => !data?.parent,
      },
    },
    {
      name: 'heading',
      type: 'text',
      maxLength: 90,
      admin: {
        description:
          'Main categories: page heading (H1) in the navy banner, e.g. "Biometric Attendance & Access Control Devices". ' +
          'Defaults to the name.',
        condition: (data) => !data?.parent,
      },
    },
    {
      name: 'intro',
      type: 'textarea',
      maxLength: 400,
      admin: {
        description:
          'Main categories: one short line under the page heading (the product count is shown above the heading). ' +
          'Also used as the search snippet.',
        condition: (data) => !data?.parent,
      },
    },
    {
      name: 'banners',
      type: 'array',
      maxRows: 2,
      labels: { singular: 'Info link', plural: 'Info links' },
      admin: {
        description:
          'Main categories: up to two short links under the intro in the navy banner, shown as ' +
          '"<question> <link label> →", e.g. "Need BioTime software? BioTime →". Left empty, a link to the ' +
          'ZKTeco page is shown. No need for a quotation link: the banner already has a "Get a Quote" button.',
        condition: (data) => !data?.parent,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'highlight',
              type: 'text',
              required: true,
              maxLength: 60,
              admin: {
                description: 'Short question before the link, e.g. "Need BioTime software?"',
              },
            },
            {
              name: 'tone',
              type: 'select',
              defaultValue: 'blue',
              admin: { description: 'Colour of the link.' },
              options: [
                { label: 'Blue', value: 'blue' },
                { label: 'Green', value: 'green' },
              ],
            },
          ],
        },
        {
          // no longer shown since the banner was made compact (2026-12-07); kept so existing notes are not lost
          name: 'text',
          type: 'text',
          maxLength: 160,
          admin: { description: 'Optional note for editors. Not shown on the website.' },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'buttonLabel',
              type: 'text',
              required: true,
              maxLength: 40,
              admin: { description: 'Link text, e.g. "BioTime".' },
            },
            {
              name: 'href',
              type: 'text',
              required: true,
              validate: (value: string | null | undefined) =>
                !value || /^\/[a-z0-9\-/#]*$/.test(value)
                  ? true
                  : 'Use a site path starting with "/", e.g. /contact-us/',
            },
          ],
        },
      ],
    },
    {
      name: 'content',
      type: 'richText',
      editor: contentEditor,
      admin: {
        description:
          'Main categories: optional longer text shown below the products (buying advice, use cases, FAQs).',
        condition: (data) => !data?.parent,
      },
    },
    {
      name: 'relatedLinks',
      type: 'array',
      labels: { singular: 'Related link', plural: 'Related links' },
      admin: {
        description:
          'Main categories: the "Related" box in the sidebar. Use site paths such as /biotime-time-attendance-system-qatar/. ' +
          'Left empty, the other main categories are shown.',
        condition: (data) => !data?.parent,
      },
      fields: [
        { name: 'label', type: 'text', required: true },
        {
          name: 'description',
          type: 'text',
          admin: { description: 'Small grey line, e.g. "BioTime software"' },
        },
        {
          name: 'href',
          type: 'text',
          required: true,
          validate: (value: string | null | undefined) =>
            !value || /^\/[a-z0-9\-/#]*$/.test(value)
              ? true
              : 'Use a site path starting with "/", e.g. /contact-us/',
        },
        {
          name: 'icon',
          type: 'select',
          options: categoryIconOptions.map((o) => ({ label: o.label, value: o.value })),
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Search engine (optional)',
      admin: { initCollapsed: true, condition: (data) => !data?.parent },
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
          admin: { description: 'Defaults to the intro.' },
        },
      ],
    },
  ],
}
