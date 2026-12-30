import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { useId } from 'react'

const CONTROL =
  'mt-1 block h-12 w-full rounded-xl border border-line bg-card px-3 text-base'

interface Common {
  label: string
  hint?: ReactNode
}

export function Field({
  label,
  hint,
  ...input
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={CONTROL}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

export function SelectField({
  label,
  hint,
  children,
  ...select
}: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select id={id} className={CONTROL} {...select}>
        {children}
      </select>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  )
}
