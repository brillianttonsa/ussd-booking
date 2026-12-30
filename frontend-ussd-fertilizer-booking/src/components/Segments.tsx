interface Props<T> {
  /** Read by screen readers. */
  label: string
  options: { value: T; text: string }[]
  value: T
  onChange: (value: T) => void
}

/** A row of choices where exactly one is active. */
export function Segments<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-card p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-10 rounded-lg px-3.5 font-semibold text-muted hover:text-ink aria-pressed:bg-brand aria-pressed:text-on-brand"
        >
          {option.text}
        </button>
      ))}
    </div>
  )
}
