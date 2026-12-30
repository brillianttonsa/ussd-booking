import type { ButtonHTMLAttributes } from 'react'
import type { LinkProps } from 'react-router'
import { Link } from 'react-router'

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold whitespace-nowrap disabled:opacity-60'

const LOOKS = {
  primary: 'bg-brand text-on-brand hover:opacity-90',
  secondary: 'border border-line bg-card text-ink hover:bg-soft',
  danger: 'bg-alert text-card hover:opacity-90',
}

type Look = keyof typeof LOOKS

export function Button({
  look = 'primary',
  type = 'button',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look }) {
  return (
    <button
      type={type}
      className={`${BASE} ${LOOKS[look]} ${className}`}
      {...props}
    />
  )
}

/** A link to another page that looks like a button. */
export function ButtonLink({
  look = 'primary',
  className = '',
  ...props
}: LinkProps & { look?: Look }) {
  return <Link className={`${BASE} ${LOOKS[look]} ${className}`} {...props} />
}
