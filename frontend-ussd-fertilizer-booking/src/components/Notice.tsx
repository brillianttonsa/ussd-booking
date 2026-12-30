import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { Button } from './Button'

/** An error next to the action that caused it. Shows nothing without one. */
export function ErrorText({ error }: { error: Error | null }) {
  const { errorText } = useI18n()
  if (!error) return null
  return (
    <p
      role="alert"
      className="rounded-xl bg-alert-soft px-3 py-2 font-medium text-alert"
    >
      {errorText(error)}
    </p>
  )
}

export function LoadError({
  error,
  onRetry,
}: {
  error: Error
  onRetry: () => void
}) {
  const { t } = useI18n()
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-card p-6">
      <ErrorText error={error} />
      <Button look="secondary" onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </div>
  )
}

export function Loading() {
  const { t } = useI18n()
  return (
    <p role="status" className="py-10 text-center text-muted">
      {t('common.loading')}
    </p>
  )
}

/** Shown instead of an empty list: says why, and what to do next. */
export function Empty({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-line bg-card px-6 py-12 text-center">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mx-auto mt-2 max-w-md space-y-5 text-muted">
        {children}
      </div>
    </div>
  )
}
