import { company } from '@/content/company'

/** WhatsApp chat link to the helpline with an enquiry about one product already typed in. */
export function whatsappProductHref(name: string, model?: string | null): string {
  const product = model && !name.includes(model) ? `${name} (${model})` : name
  const text = `Hello Allied Enterprises, I would like a quotation for the ${product}.`
  return `${company.helpline.whatsapp}?text=${encodeURIComponent(text)}`
}
