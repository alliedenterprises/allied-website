import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { RichText } from '@payloadcms/richtext-lexical/react'

import styles from './RichTextContent.module.css'

/** True when a Payload rich text value has at least one non-empty block. */
export function hasRichText(value: unknown): value is SerializedEditorState {
  const root = (value as SerializedEditorState | null | undefined)?.root
  if (!root?.children?.length) return false
  return root.children.some((node) => {
    const children = (node as { children?: unknown[] }).children
    return node.type !== 'paragraph' || (Array.isArray(children) && children.length > 0)
  })
}

/**
 * Rendered rich text (Payload Lexical) with the site's typography. Rendered on the server.
 * `product` is the smaller type scale used for the product page description.
 */
export function RichTextContent({
  data,
  className,
  variant = 'default',
}: {
  data: SerializedEditorState
  className?: string
  variant?: 'default' | 'product'
}) {
  const classes = [styles.content, variant === 'product' ? styles.product : '', className ?? '']
  return <RichText data={data} className={classes.join(' ').trim()} />
}
