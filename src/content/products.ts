// /products/ overview page copy. Categories and products are managed in Payload
// (src/collections/ProductCategories.ts, src/collections/Products.ts).
// The old WordPress /products/ page was an empty placeholder that Google shows as a "Products" sitelink
// under the brand search; it redirected to /zkteco-qatar/ until this page was built (owner approved 2026-11-30).

export const productsPage = {
  path: '/products/',
  heading: 'Our Products',
  title: 'ZKTeco Products in Qatar: Biometric, Access Control & Entrance | Allied Enterprises',
  description:
    'ZKTeco biometric devices, access control and entrance systems in Qatar, with photos and technical specifications. Ask Allied Enterprises in Doha for a quote.',
  intro:
    'Biometric attendance devices, access control and entrance systems we supply, install and support in Qatar. Choose a category to see the models and their technical specifications.',
  empty: {
    text: 'Our product catalogue is being updated. For current models and prices,',
    cta: { label: 'contact our team', href: '/contact-us/' },
  },
  // used for the category sidebar "Related" box when a category has no related links of its own
  serviceLinks: [
    {
      label: 'Time & Attendance',
      description: 'BioTime software',
      href: '/biotime-time-attendance-system-qatar/',
      icon: 'software',
    },
    {
      label: 'Access Control System',
      description: 'Installation in Qatar',
      href: '/access-control-system-qatar/',
      icon: 'lock',
    },
  ],
  contact: { label: 'Contact Us', href: '/contact-us/' },
  quoteGeneral: 'Hello Allied Enterprises, I would like help choosing a product and a quotation.',
} as const

// Category page (/products/<category>/) banner and its info cards around the Payload content.
// The "Authorized ZKTeco Distributor" badge rests on the 2026 certificate for Qatar (src/content/zkteco.ts).
export const categoryPage = {
  heroBadge: 'Authorized ZKTeco Distributor',
  heroLocation: 'Doha, Qatar',
  // shown when a category has no info cards of its own in Payload
  defaultBanners: [
    {
      tone: 'blue',
      highlight: 'ZKTeco in Qatar?',
      text: 'See our ZKTeco page: product families, BioTime software, our 2026 distributor certificate and local support.',
      buttonLabel: 'ZKTeco Qatar',
      href: '/zkteco-qatar/',
    },
    {
      tone: 'green',
      highlight: 'Need help choosing?',
      text: 'Tell us your staff numbers, doors or site and our Doha team will suggest models and send a quotation.',
      buttonLabel: 'Request a Quote',
      href: '/contact-us/',
    },
  ],
} as const
