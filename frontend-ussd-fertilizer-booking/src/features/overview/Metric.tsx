import type { IconName } from '../../components/Icon'
import { Icon } from '../../components/Icon'

interface Props {
  label: string
  value: string
  note: string
  icon: IconName
}

/** One key figure. */
export function Metric({ label, value, note, icon }: Props) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-muted">{label}</p>
        <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-soft text-good sm:grid">
          <Icon name={icon} />
        </span>
      </div>
      <p className="mt-2 text-2xl font-extrabold break-words">{value}</p>
      <p className="mt-1 text-sm text-muted">{note}</p>
    </div>
  )
}
