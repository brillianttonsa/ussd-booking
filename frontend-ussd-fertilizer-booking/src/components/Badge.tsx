import type { ReactNode } from 'react'

const TONES = {
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  alert: 'bg-alert-soft text-alert',
  quiet: 'bg-soft text-muted',
}

export type Tone = keyof typeof TONES

/** Small label for a status. The word carries the meaning, not the color. */
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}
