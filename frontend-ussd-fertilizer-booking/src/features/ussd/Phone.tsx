import type { Step } from './steps'

const KEYS = [
  ['1', ''],
  ['2', 'abc'],
  ['3', 'def'],
  ['4', 'ghi'],
  ['5', 'jkl'],
  ['6', 'mno'],
  ['7', 'pqrs'],
  ['8', 'tuv'],
  ['9', 'wxyz'],
  ['*', ''],
  ['0', '+'],
  ['#', ''],
]

const KEY =
  'grid h-11 place-items-center rounded-lg bg-[#33413a] text-lg leading-none font-bold text-white disabled:opacity-100'
const HINT = 'ring-4 ring-[#b7d75b]'

interface Props {
  step: Step
  callLabel: string
  onNext: () => void
}

/**
 * A simple keypad phone. Only the key the farmer needs next works, and it is
 * ringed in lime. Colors are fixed: a phone does not follow the theme.
 */
export function Phone({ step, callLabel, onNext }: Props) {
  const { key, kind, screen, typed } = step
  return (
    <div className="mx-auto w-72 rounded-[2.5rem] border-4 border-[#0f1712] bg-[#1f2a24] p-5 shadow-xl">
      <div
        aria-hidden="true"
        className="mx-auto mb-4 h-1.5 w-14 rounded-full bg-[#0f1712]"
      />
      <div className="flex h-72 flex-col overflow-hidden rounded-xl border-4 border-[#0f1712] bg-[#dfeac2] text-[#1b2a1e]">
        <p className="flex justify-between border-b border-[#b9c99a] px-3 py-1 text-xs font-bold">
          <span>{kind === 'sms' ? 'SMS: MBOLEA' : 'USSD'}</span>
          <span>08:38</span>
        </p>
        <p
          lang="sw"
          aria-live="polite"
          className={`grow px-3 py-2 whitespace-pre-line ${
            screen.startsWith('*') ? 'grid place-items-center text-4xl font-bold' : 'text-[15px] leading-snug'
          }`}
        >
          {screen}
        </p>
        {typed && (
          <p className="m-2 rounded border-2 border-[#1b2a1e] bg-white/60 px-2 py-1 font-semibold">
            {typed}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={key !== 'call'}
        onClick={onNext}
        aria-label={callLabel}
        className={`my-3 grid h-10 w-full place-items-center rounded-full bg-[#3f8f46] text-white ${key === 'call' ? HINT : ''}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M6.6 2.8 9.4 8 7.6 10c1.2 2.7 3.6 5.1 6.4 6.4l2-1.8 5.2 2.8c-.4 2.5-2 4-4.4 3.8C9.5 20.5 3.5 14.5 2.8 7.2 2.6 4.8 4.1 3.2 6.6 2.8z"
          />
        </svg>
      </button>
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map(([digit, letters]) => (
          <button
            key={digit}
            type="button"
            disabled={digit !== key}
            onClick={onNext}
            className={`${KEY} ${digit === key ? HINT : ''}`}
          >
            <span>
              {digit}
              <span
                aria-hidden="true"
                className="ml-1 text-[10px] font-medium text-white/60"
              >
                {letters}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
