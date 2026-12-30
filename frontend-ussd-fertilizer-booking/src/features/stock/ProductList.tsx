import { useState } from 'react'
import type { Product } from '../../api/types'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { Empty, LoadError, Loading } from '../../components/Notice'
import { useI18n } from '../../i18n'
import { money } from '../../lib/format'
import { ProductForm } from './ProductForm'
import { RestockForm } from './RestockForm'
import { useProducts } from './useStock'

/** At this many bags or fewer the seller is warned. */
const LOW_STOCK = 5

type Open =
  | { form: 'add' }
  | { form: 'edit' | 'restock'; product: Product }
  | null

export function ProductList({ shopId }: { shopId: string }) {
  const { t } = useI18n()
  const products = useProducts(shopId)
  const [open, setOpen] = useState<Open>(null)
  const close = () => setOpen(null)

  if (products.isPending) return <Loading />
  if (products.isError) {
    return (
      <LoadError error={products.error} onRetry={() => products.refetch()} />
    )
  }

  return (
    <>
      {products.data.length === 0 ? (
        <Empty title={t('stock.none')}>
          <p>{t('stock.noneText')}</p>
          <Button onClick={() => setOpen({ form: 'add' })}>
            {t('stock.add')}
          </Button>
        </Empty>
      ) : (
        <>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
            {products.data.map((product) => (
              <li
                key={product.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5"
              >
                <Quantity value={product.quantity} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="text-lg font-bold break-words">
                    {product.name}
                  </p>
                  <p>{t('stock.perBag', { price: money(product.priceTzs) })}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    look="secondary"
                    aria-label={t('stock.editProduct', { name: product.name })}
                    onClick={() => setOpen({ form: 'edit', product })}
                  >
                    {t('stock.edit')}
                  </Button>
                  <Button
                    aria-label={t('stock.addBagsOf', { name: product.name })}
                    onClick={() => setOpen({ form: 'restock', product })}
                  >
                    {t('stock.addBags')}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Button
            look="secondary"
            className="mt-4"
            onClick={() => setOpen({ form: 'add' })}
          >
            {t('stock.add')}
          </Button>
        </>
      )}

      {open?.form === 'add' && (
        <Dialog title={t('stock.add')} onClose={close}>
          <ProductForm shopId={shopId} onSaved={close} />
        </Dialog>
      )}
      {open?.form === 'edit' && (
        <Dialog title={t('stock.editProduct', { name: open.product.name })} onClose={close}>
          <ProductForm
            shopId={shopId}
            product={open.product}
            onSaved={close}
          />
        </Dialog>
      )}
      {open?.form === 'restock' && (
        <Dialog title={t('stock.addBagsOf', { name: open.product.name })} onClose={close}>
          <RestockForm product={open.product} onSaved={close} />
        </Dialog>
      )}
    </>
  )
}

function Quantity({ value }: { value: number }) {
  const { t, bags } = useI18n()
  return (
    <div className="w-32">
      <p className="text-xl leading-none font-extrabold first-letter:uppercase">
        {bags(value)}
      </p>
      {value <= LOW_STOCK && (
        <p
          className={`mt-1.5 text-sm font-semibold ${value === 0 ? 'text-alert' : 'text-warn'}`}
        >
          {t(value === 0 ? 'stock.soldOut' : 'stock.low')}
        </p>
      )}
    </div>
  )
}
