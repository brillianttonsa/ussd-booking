import type { Ref } from 'react'
import type { Order, Seller } from '../../api/types'
import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n'
import { money, phone } from '../../lib/format'

export type Paper = 'a4' | 'roll'

interface Props {
  ref: Ref<HTMLDivElement>
  order: Order
  location: string
  seller: Seller
  paper: Paper
}

/** The printed receipt. Always light, whatever theme the dashboard uses. */
export function Receipt({ ref, order, location, seller, paper }: Props) {
  const { t, fullDate } = useI18n()
  const roll = paper === 'roll'

  const details = [
    [t('receipt.number'), order.reference],
    [t('receipt.date'), fullDate(order.updatedAt)],
    [t('receipt.customer'), order.farmerName],
    [t('receipt.phone'), phone(order.farmerPhone)],
  ]

  return (
    <article
      ref={ref}
      data-theme="light"
      className={`mx-auto bg-white text-black shadow-lg print:shadow-none ${
        roll ? 'w-[80mm] px-[5mm] py-[5mm] text-[13px]' : 'p-10 print:p-0'
      }`}
    >
      <header
        className={
          roll
            ? 'text-center'
            : 'flex items-start justify-between gap-6 border-b-4 border-[#234c36] pb-6'
        }
      >
        <div>
          <p className={roll ? 'text-lg font-extrabold' : 'text-3xl font-extrabold'}>
            {order.shop.name}
          </p>
          <p className="mt-1">{location}</p>
          <p>{phone(seller.phone)}</p>
        </div>
        <div className={roll ? 'mt-3 border-y border-dashed border-black py-1' : 'text-right'}>
          <h1 className={roll ? 'text-base font-bold' : 'text-2xl font-bold'}>
            {t('receipt.title')}
          </h1>
          {!roll && (
            <p className="mt-3 inline-block rounded border-2 border-[#234c36] px-3 py-1 text-lg font-extrabold text-[#234c36]">
              {t('receipt.paid')}
            </p>
          )}
        </div>
      </header>

      <dl
        className={
          roll
            ? 'my-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5'
            : 'my-8 grid grid-cols-2 gap-x-10 gap-y-4'
        }
      >
        {details.map(([label, value]) => (
          <div key={label} className={roll ? 'contents' : undefined}>
            <dt className="text-[#444]">{label}</dt>
            <dd
              className={`font-semibold break-words ${roll ? 'text-right' : 'text-lg'}`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {roll ? (
        <div className="border-t border-dashed border-black py-2">
          <p className="font-bold">{order.productName}</p>
          <p className="flex justify-between">
            <span>
              {order.quantity} x {order.unitPriceTzs.toLocaleString('en-US')}
            </span>
            <span>{order.totalTzs.toLocaleString('en-US')}</span>
          </p>
        </div>
      ) : (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-black">
              <th className="py-2">{t('receipt.item')}</th>
              <th className="py-2 text-right">{t('receipt.quantity')}</th>
              <th className="py-2 text-right">{t('receipt.price')}</th>
              <th className="py-2 text-right">{t('receipt.amount')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#ccc] tabular-nums">
              <td className="py-3">{order.productName}</td>
              <td className="py-3 text-right">{order.quantity}</td>
              <td className="py-3 text-right">{money(order.unitPriceTzs)}</td>
              <td className="py-3 text-right">{money(order.totalTzs)}</td>
            </tr>
          </tbody>
        </table>
      )}

      <p
        className={`flex items-baseline justify-between gap-4 font-extrabold ${
          roll
            ? 'border-y border-dashed border-black py-2 text-base'
            : 'ml-auto mt-4 w-full max-w-sm text-2xl'
        }`}
      >
        <span>{t('receipt.total')}</span>
        <span className="whitespace-nowrap">{money(order.totalTzs)}</span>
      </p>

      <p className={roll ? 'mt-3' : 'mt-10'}>
        {t('receipt.servedBy')}: <strong>{seller.name}</strong>
      </p>

      {!roll && (
        <div className="mt-16 grid grid-cols-2 gap-16">
          {(['receipt.sellerSign', 'receipt.customerSign'] as const).map(
            (key) => (
              <p key={key} className="border-t border-black pt-2 text-sm">
                {t(key)}
              </p>
            ),
          )}
        </div>
      )}

      <footer
        className={
          roll
            ? 'mt-3 text-center'
            : 'mt-12 flex items-end justify-between gap-6 border-t border-[#ccc] pt-5'
        }
      >
        <div>
          <p className="font-bold">{t('receipt.thanks')}</p>
          <p className={`mt-1 text-[#444] ${roll ? 'text-[11px]' : 'text-sm'}`}>
            {t('receipt.fiscal')}
          </p>
        </div>
        {!roll && (
          <span className="text-[#234c36]">
            <Icon name="leaf" size={40} />
          </span>
        )}
      </footer>
    </article>
  )
}
