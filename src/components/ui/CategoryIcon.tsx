import type { CategoryIconName } from '@/content/productIcons'

type IconName = CategoryIconName | 'grid'

const paths: Record<IconName, string[]> = {
  fingerprint: [
    'M12 11v3a8 8 0 0 1-1.5 4.7',
    'M8.5 12a3.5 3.5 0 0 1 7 0v1.5a12 12 0 0 1-1 4.8',
    'M5.5 13.5V12a6.5 6.5 0 0 1 11.6-4',
    'M18.4 10.5c.1.5.1 1 .1 1.5v1a15 15 0 0 1-.6 4',
    'M6.6 17.5A9 9 0 0 0 8.4 14',
    'M4 9.5a9 9 0 0 1 2.3-3.7A9 9 0 0 1 16 4',
  ],
  face: [
    'M4 8V6a2 2 0 0 1 2-2h2',
    'M16 4h2a2 2 0 0 1 2 2v2',
    'M20 16v2a2 2 0 0 1-2 2h-2',
    'M8 20H6a2 2 0 0 1-2-2v-2',
    'M9 10h.01M15 10h.01',
    'M9.5 15a3.5 3.5 0 0 0 5 0',
  ],
  shield: ['M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6z'],
  lock: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3', 'M12 15v2'],
  entrance: ['M4 20V6a2 2 0 0 1 2-2h3v16', 'M15 4h3a2 2 0 0 1 2 2v14', 'M9 12h6', 'M3 20h18'],
  barrier: ['M4 20V9', 'M2 20h4', 'M4 11h16', 'M8 11l2-2M12 11l2-2M16 11l2-2'],
  layers: ['m12 3 9 5-9 5-9-5z', 'm3 13 9 5 9-5', 'm3 17.5 9 4.5 9-4.5'],
  card: ['M3 6h18v12H3z', 'M3 10h18', 'M7 15h4'],
  software: ['M3 4h18v12H3z', 'M8 20h8', 'M12 16v4', 'm9 9 2 2-2 2', 'M13 13h2'],
  camera: ['M3 8h4l2-3h6l2 3h4v11H3z', 'M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
}

type CategoryIconProps = { name: IconName | null | undefined; className?: string }

/** Decorative line icon for a product category (menu, sidebar, cards). Falls back to the grid icon. */
export function CategoryIcon({ name, className }: CategoryIconProps) {
  const d = paths[name ?? 'grid'] ?? paths.grid
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  )
}
