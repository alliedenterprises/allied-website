import type { Metadata } from 'next'

import { pageMetadata } from '@/lib/seo'

import { CheckGrid } from '@/components/sections/CheckGrid'
import { CtaBanner } from '@/components/sections/CtaBanner'
import { FaqList } from '@/components/sections/FaqList'
import { ProcessSteps } from '@/components/sections/ProcessSteps'
import { ProductFamilyGrid } from '@/components/sections/ProductFamilyGrid'
import { SplitFeature } from '@/components/sections/SplitFeature'
import { ZktecoHero } from '@/components/sections/ZktecoHero'
import { company } from '@/content/company'
import { ctaBanner } from '@/content/home'
import {
  zktecoAward,
  zktecoCertificate,
  zktecoFaq,
  zktecoHero,
  zktecoInstallation,
  zktecoProcess,
  zktecoProducts,
  zktecoWhy,
} from '@/content/zkteco'

export const metadata: Metadata = pageMetadata({
  title: 'ZKTeco Supplier in Qatar: Authorized Distributor | Allied Enterprises',
  description:
    'ZKTeco supplier and authorized distributor in Qatar: attendance terminals, BioTime, access control and barriers, installed and supported by our team in Doha.',
  path: '/zkteco-qatar/',
})

export default function ZktecoPage() {
  return (
    <>
      <ZktecoHero
        path="/zkteco-qatar/"
        heading={zktecoHero.heading}
        lead={zktecoHero.lead}
        text={zktecoHero.text}
        image={zktecoHero.image}
        badge={zktecoHero.badge}
        methods={zktecoHero.methods}
        stats={zktecoHero.stats}
        primary={zktecoHero.primary}
        phone={company.phone}
        whatsapp={company.helpline.whatsapp}
      />
      <ProductFamilyGrid
        id="products-heading"
        heading={zktecoProducts.heading}
        intro={zktecoProducts.intro}
        items={zktecoProducts.items}
        links={zktecoProducts.links}
      />
      <SplitFeature
        id="certificate-heading"
        heading={zktecoCertificate.heading}
        text={zktecoCertificate.text}
        links={zktecoCertificate.links}
        image={zktecoCertificate.image}
        imageStyle="document"
        tinted
      />
      <SplitFeature
        id="award-heading"
        heading={zktecoAward.heading}
        text={zktecoAward.text}
        links={zktecoAward.links}
        image={zktecoAward.image}
        imageStyle="product"
        imageSide="right"
      />
      <CheckGrid
        id="why-heading"
        heading={zktecoWhy.heading}
        items={zktecoWhy.items}
        links={zktecoWhy.links}
      />
      <SplitFeature
        id="installation-heading"
        heading={zktecoInstallation.heading}
        text={zktecoInstallation.text}
        links={zktecoInstallation.links}
      />
      <ProcessSteps
        id="process-heading"
        heading={zktecoProcess.heading}
        intro={zktecoProcess.intro}
        steps={zktecoProcess.steps}
        contact={zktecoProcess.contact}
        phone={company.phone}
        whatsapp={{ display: company.helpline.display, href: company.helpline.whatsapp }}
        email={company.email}
      />
      <FaqList heading={zktecoFaq.heading} items={zktecoFaq.items} />
      <CtaBanner
        eyebrow={ctaBanner.eyebrow}
        heading={ctaBanner.heading}
        text={ctaBanner.text}
        cta={ctaBanner.cta}
      />
    </>
  )
}
