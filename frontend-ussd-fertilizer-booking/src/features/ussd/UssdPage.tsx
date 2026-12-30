import { useState } from 'react'
import { Button } from '../../components/Button'
import { Card, PageHead } from '../../components/Card'
import { useI18n } from '../../i18n'
import { Phone } from './Phone'
import type { Step } from './steps'
import { STEPS } from './steps'

/** Shows sellers the farmer's side with a fixed example. No request is sent. */
export function UssdPage() {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)
  const step = STEPS[index]
  const isLast = index === STEPS.length - 1
  const next = () => setIndex(isLast ? 0 : index + 1)

  function action({ key, typed }: Step) {
    if (typed) return t('ussd.type', { text: typed })
    if (key === 'call') return t('ussd.call')
    return key ? t('ussd.press', { key }) : null
  }

  return (
    <>
      <PageHead title={t('nav.ussd')} intro={t('ussd.intro')} />
      <div className="grid gap-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start">
        <Phone step={step} callLabel={t('ussd.call')} onNext={next} />
        <Card>
          <div aria-live="polite" className="min-h-40">
            <p className="font-semibold text-muted">
              {t('ussd.step', { step: index + 1, steps: STEPS.length })}
            </p>
            <h2 className="mt-1 text-2xl font-bold">{t(step.title)}</h2>
            <p className="mt-2 max-w-prose text-lg">{t(step.text)}</p>
            {action(step) && (
              <p className="mt-3 inline-block rounded-lg bg-soft px-3 py-1.5 font-semibold">
                {action(step)}
              </p>
            )}
          </div>
          <div className="mt-5 flex gap-2">
            <Button
              look="secondary"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              {t('ussd.previous')}
            </Button>
            <Button onClick={next}>
              {t(isLast ? 'ussd.restart' : 'ussd.next')}
            </Button>
          </div>
          <ol className="mt-6 grid gap-x-6 border-t border-line pt-4 sm:grid-cols-2">
            {STEPS.map(({ title }, position) => (
              <li key={title}>
                <button
                  type="button"
                  aria-current={position === index ? 'step' : undefined}
                  onClick={() => setIndex(position)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-muted hover:text-ink aria-[current]:bg-soft aria-[current]:font-bold aria-[current]:text-ink"
                >
                  <span className="w-5 text-right tabular-nums">
                    {position + 1}
                  </span>
                  {t(title)}
                </button>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  )
}
