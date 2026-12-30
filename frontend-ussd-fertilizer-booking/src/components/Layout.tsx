import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { setSession } from '../api/session'
import type { Seller } from '../api/types'
import { usePendingCount } from '../features/orders/useOrders'
import { useI18n } from '../i18n'
import type { TextKey } from '../i18n/en'
import { phone } from '../lib/format'
import type { IconName } from './Icon'
import { Icon } from './Icon'
import { Preferences } from './Preferences'

const NAV: { to: string; icon: IconName; text: TextKey; short?: TextKey }[] = [
  { to: '/', icon: 'overview', text: 'nav.overview' },
  { to: '/orders', icon: 'orders', text: 'nav.orders' },
  { to: '/stock', icon: 'stock', text: 'nav.stock', short: 'nav.stockShort' },
  {
    to: '/messages',
    icon: 'messages',
    text: 'nav.messages',
    short: 'nav.messagesShort',
  },
  { to: '/ussd', icon: 'phone', text: 'nav.ussd', short: 'nav.ussdShort' },
]

/** Sidebar and top bar around every signed-in page. */
export function Layout({ seller }: { seller: Seller }) {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const pending = usePendingCount()
  const current = NAV.find(({ to }) => to === pathname)

  // Visible even while the seller works in another browser tab.
  useEffect(() => {
    document.title = pending
      ? `(${pending}) Mbolea Kiganjani`
      : 'Mbolea Kiganjani'
  }, [pending])

  function signOut() {
    setSession(null)
    queryClient.clear() // the next seller must not see this one's data
  }

  return (
    <div className="min-h-dvh lg:flex">
      {/* A sidebar on computers, a bar at the bottom on phones. */}
      <aside className="fixed inset-x-0 bottom-0 z-10 bg-side text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:p-5">
        <div className="mb-10 hidden items-center gap-3 lg:flex">
          <Brand />
        </div>
        <nav
          aria-label={t('nav.menu')}
          className="grid grid-cols-5 gap-1 p-1 lg:grid-cols-1 lg:p-0"
        >
          {NAV.map(({ to, icon, text, short = text }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className="relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-xs leading-tight font-semibold text-white/80 hover:bg-white/10 aria-[current=page]:bg-lime aria-[current=page]:text-on-lime lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:text-left lg:text-base"
            >
              <Icon name={icon} />
              <span className="lg:hidden">{t(short)}</span>
              <span className="hidden lg:inline">{t(text)}</span>
              {to === '/orders' && pending > 0 && (
                <span className="absolute top-1 right-2 rounded-full bg-[#f5b719] px-1.5 text-xs font-bold text-[#1d3329] lg:static lg:ml-auto lg:px-2 lg:text-sm">
                  <span aria-hidden="true">{pending}</span>
                  <span className="sr-only">
                    {t('nav.waiting', { count: pending })}
                  </span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto hidden border-t border-white/20 pt-5 lg:block">
          <p className="truncate font-semibold">{seller.name}</p>
          <p className="text-sm text-white/75">{phone(seller.phone)}</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-20 lg:pb-0">
        <header className="flex min-h-16 items-center justify-between gap-3 border-b border-line bg-card px-4 lg:px-8">
          <p className="hidden font-semibold lg:block">
            {current && t(current.text)}
          </p>
          <div className="flex items-center gap-2 lg:hidden">
            <Brand small />
          </div>
          <div className="flex items-center gap-2">
            <Preferences />
            <button
              type="button"
              onClick={signOut}
              aria-label={t('nav.signOut')}
              title={t('nav.signOut')}
              className="grid size-10 place-items-center rounded-xl border border-line text-ink hover:bg-soft"
            >
              <Icon name="signOut" />
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function Brand({ small = false }: { small?: boolean }) {
  return (
    <>
      <span
        className={`grid shrink-0 place-items-center rounded-xl bg-lime text-on-lime ${small ? 'size-9' : 'size-12'}`}
      >
        <Icon name="leaf" size={small ? 20 : 28} />
      </span>
      <span
        className={
          small
            ? 'hidden font-extrabold min-[430px]:block'
            : 'text-xl leading-tight font-extrabold'
        }
      >
        Mbolea {!small && <br />}Kiganjani
      </span>
    </>
  )
}
