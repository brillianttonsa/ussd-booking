import type { ReactNode } from 'react'

interface Props {
  title?: string
  note?: string
  /** A link or button at the right of the title. */
  action?: ReactNode
  className?: string
  children: ReactNode
}

/** White box that groups one subject. */
export function Card({ title, note, action, className = '', children }: Props) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-line bg-card p-5 ${className}`}
    >
      {title && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{title}</h2>
            {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

/** Title and one-line explanation at the top of a page. */
export function PageHead({
  title,
  intro,
  action,
}: {
  title: string
  intro: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-1 max-w-2xl text-muted">{intro}</p>
      </div>
      {action}
    </div>
  )
}
