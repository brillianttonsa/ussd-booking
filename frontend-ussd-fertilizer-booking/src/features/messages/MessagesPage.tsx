import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { messagesApi } from '../../api/endpoints'
import type { Message } from '../../api/types'
import type { Tone } from '../../components/Badge'
import { Badge } from '../../components/Badge'
import { Card, PageHead } from '../../components/Card'
import { Empty, LoadError, Loading } from '../../components/Notice'
import { Pager } from '../../components/Pager'
import { useI18n } from '../../i18n'
import { phone } from '../../lib/format'

const TONES: Record<Message['status'], Tone> = {
  queued: 'warn',
  sent: 'good',
  failed: 'alert',
  simulated: 'quiet',
}

/** Every SMS sent to farmers, so the seller knows what they were told. */
export function MessagesPage() {
  const { t, dateTime } = useI18n()
  const [page, setPage] = useState(1)
  const messages = useQuery({
    queryKey: ['messages', page],
    queryFn: () => messagesApi.list(page),
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
  })

  if (messages.isPending) return <Loading />
  if (messages.isError) {
    return (
      <LoadError error={messages.error} onRetry={() => messages.refetch()} />
    )
  }
  const { items, total, limit } = messages.data

  return (
    <>
      <PageHead title={t('nav.messages')} intro={t('messages.intro')} />
      {items.some(({ status }) => status === 'simulated') && (
        <p className="mb-4 rounded-xl bg-warn-soft px-4 py-3 font-medium text-warn">
          {t('messages.testMode')}
        </p>
      )}
      {items.length === 0 ? (
        <Empty title={t('messages.none')}>
          <p>{t('messages.noneText')}</p>
        </Empty>
      ) : (
        <Card>
          <ul className="-my-4 divide-y divide-line">
            {items.map((message) => (
              <li key={message.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="font-bold">
                    {t(`messages.${message.type}`)} · {message.order.reference}
                  </p>
                  <Badge tone={TONES[message.status]}>
                    {t(`messages.${message.status}`)}
                  </Badge>
                </div>
                {/* The SMS itself is always in Swahili. */}
                <p lang="sw" className="mt-1 max-w-3xl">
                  {message.body}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {message.order.farmerName}, {phone(message.phone)} ·{' '}
                  {dateTime(message.sentAt ?? message.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Pager page={page} total={total} limit={limit} onChange={setPage} />
    </>
  )
}
