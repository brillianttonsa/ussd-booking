import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { authApi } from '../../api/endpoints'
import { setSession } from '../../api/session'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { ErrorText } from '../../components/Notice'
import { Preferences } from '../../components/Preferences'
import { useI18n } from '../../i18n'

/** Sign in and registration share one page; registration adds the name. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useI18n()
  const isNew = mode === 'register'
  const submit = useMutation({
    mutationFn: (form: FormData) => {
      const text = (name: string) => String(form.get(name))
      const body = { phone: text('phone'), password: text('password') }
      return isNew
        ? authApi.register({ ...body, name: text('name') })
        : authApi.login(body)
    },
    onSuccess: setSession, // App.tsx then opens the dashboard
  })

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit.mutate(new FormData(event.currentTarget))
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-end bg-side px-6 py-8 text-white lg:p-16">
        <BagPicture />
        <p className="text-4xl leading-tight font-extrabold lg:text-5xl">
          Mbolea Kiganjani
        </p>
        <p className="mt-3 max-w-md text-lg text-white/85">
          {t('auth.tagline')}
        </p>
      </div>
      <main className="flex flex-col px-6 py-6">
        <div className="self-end">
          <Preferences />
        </div>
        <form
          key={mode}
          onSubmit={onSubmit}
          className="m-auto w-full max-w-sm space-y-5 py-8"
        >
          <h1 className="text-3xl font-bold">
            {t(isNew ? 'auth.create' : 'auth.signIn')}
          </h1>
          {isNew && (
            <Field
              label={t('auth.name')}
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={80}
            />
          )}
          <Field
            label={t('auth.phone')}
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="0712 345 678"
            required
          />
          <Field
            label={t('auth.password')}
            name="password"
            type="password"
            autoComplete={isNew ? 'new-password' : 'current-password'}
            required
            minLength={isNew ? 8 : undefined}
            maxLength={72}
            hint={isNew ? t('auth.passwordHint') : undefined}
          />
          <ErrorText error={submit.error} />
          <Button type="submit" className="w-full" disabled={submit.isPending}>
            {t(isNew ? 'auth.createButton' : 'auth.signIn')}
          </Button>
          <p className="text-muted">
            {t(isNew ? 'auth.haveAccount' : 'auth.newSeller')}{' '}
            <Link
              to={isNew ? '/login' : '/register'}
              className="font-semibold text-ink underline underline-offset-4"
            >
              {t(isNew ? 'auth.signIn' : 'auth.createButton')}
            </Link>
          </p>
        </form>
      </main>
    </div>
  )
}

/** Three stacked fertilizer bags. Decoration, hidden on small screens. */
function BagPicture() {
  const bag =
    'M8 10c16 6 28-3 44 1s34 4 52-1c12 26 12 58 0 84-34 7-62 7-96 0C-3 68-3 36 8 10z'
  return (
    <svg
      viewBox="0 0 260 230"
      aria-hidden="true"
      className="mb-auto hidden w-full max-w-md lg:block"
    >
      {[
        { x: 8, y: 122, fill: '#e9e4d2', label: 'DAP' },
        { x: 136, y: 122, fill: '#f5b719', label: 'NPK' },
        { x: 72, y: 20, fill: '#fffdf5', label: 'UREA' },
      ].map(({ x, y, fill, label }) => (
        <g key={label} transform={`translate(${x} ${y})`}>
          <path d={bag} fill={fill} />
          <path
            d="M104 10c12 26 12 58 0 84-8 2-14 3-22 4 9-28 9-60 1-86 7 0 14 0 21-2z"
            fill="#0b2a1f"
            opacity=".14"
          />
          <path
            d="M10 18c16 5 27-3 42 1s33 4 50-1"
            fill="none"
            stroke="#0b2a1f"
            strokeDasharray="4 3"
          />
          <text
            x="52"
            y="62"
            textAnchor="middle"
            fontSize="24"
            fontWeight="800"
            fill="#173d30"
          >
            {label}
          </text>
          <text
            x="52"
            y="80"
            textAnchor="middle"
            fontSize="12"
            fontWeight="600"
            fill="#173d30"
          >
            50 kg
          </text>
        </g>
      ))}
    </svg>
  )
}
