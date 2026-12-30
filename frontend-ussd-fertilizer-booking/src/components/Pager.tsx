import { useI18n } from '../i18n'
import { Button } from './Button'

interface Props {
  page: number
  total: number
  limit: number
  onChange: (page: number) => void
}

/** Newer / older buttons. Hidden when everything fits on one page. */
export function Pager({ page, total, limit, onChange }: Props) {
  const { t } = useI18n()
  const pages = Math.max(1, Math.ceil(total / limit))
  if (pages === 1) return null
  return (
    <div className="mt-5 flex items-center justify-between gap-3">
      <Button
        look="secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        {t('common.newer')}
      </Button>
      <span className="text-muted">{t('common.page', { page, pages })}</span>
      <Button
        look="secondary"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        {t('common.older')}
      </Button>
    </div>
  )
}
