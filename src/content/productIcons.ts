// Line icons editors can pick for a product category (menu, category sidebar, overview cards).
// The SVG paths live in src/components/ui/CategoryIcon.tsx; keep the two lists in sync.
export const categoryIconOptions = [
  { label: 'Fingerprint', value: 'fingerprint' },
  { label: 'Face recognition', value: 'face' },
  { label: 'Shield (security)', value: 'shield' },
  { label: 'Lock / access panel', value: 'lock' },
  { label: 'Entrance / turnstile', value: 'entrance' },
  { label: 'Vehicle barrier', value: 'barrier' },
  { label: 'Layers (multi-biometric)', value: 'layers' },
  { label: 'Card / RFID', value: 'card' },
  { label: 'Software', value: 'software' },
  { label: 'Camera', value: 'camera' },
] as const

export type CategoryIconName = (typeof categoryIconOptions)[number]['value']
