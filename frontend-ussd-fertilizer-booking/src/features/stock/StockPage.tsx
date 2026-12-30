import { useState } from 'react'
import type { Shop } from '../../api/types'
import { Button } from '../../components/Button'
import { PageHead } from '../../components/Card'
import { Dialog } from '../../components/Dialog'
import { Empty, LoadError, Loading } from '../../components/Notice'
import { Segments } from '../../components/Segments'
import { useI18n } from '../../i18n'
import { ProductList } from './ProductList'
import { ShopForm } from './ShopForm'
import { useShops } from './useStock'

export function StockPage() {
  const { t } = useI18n()
  const shops = useShops()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [form, setForm] = useState<'create' | 'edit' | null>(null)

  if (shops.isPending) return <Loading />
  if (shops.isError) {
    return <LoadError error={shops.error} onRetry={() => shops.refetch()} />
  }

  function onSaved(shop: Shop) {
    setSelectedId(shop.id)
    setForm(null)
  }

  const shop =
    shops.data.find(({ id }) => id === selectedId) ?? shops.data.at(0)

  if (!shop) {
    return (
      <>
        <PageHead title={t('nav.stock')} intro={t('stock.intro')} />
        <Empty title={t('stock.firstShop')}>
          <p>{t('stock.firstShopText')}</p>
          <ShopForm onSaved={onSaved} />
        </Empty>
      </>
    )
  }

  return (
    <>
      <PageHead
        title={t('nav.stock')}
        intro={t('stock.intro')}
        action={
          <Button look="secondary" onClick={() => setForm('create')}>
            {t('stock.newShop')}
          </Button>
        }
      />

      {shops.data.length > 1 && (
        <Segments
          label={t('stock.chooseShop')}
          value={shop.id}
          options={shops.data.map(({ id, name }) => ({ value: id, text: name }))}
          onChange={setSelectedId}
        />
      )}

      <div className="mt-4 mb-3 flex flex-wrap items-center gap-x-4">
        <h2 className="text-xl font-bold">
          {shop.name}
          <span className="font-normal text-muted">, {shop.location.name}</span>
        </h2>
        <button
          type="button"
          onClick={() => setForm('edit')}
          className="min-h-11 font-semibold underline underline-offset-4"
        >
          {t('stock.editShop')}
        </button>
      </div>
      <ProductList key={shop.id} shopId={shop.id} />

      {form && (
        <Dialog
          title={t(form === 'edit' ? 'stock.editShop' : 'stock.newShop')}
          onClose={() => setForm(null)}
        >
          <ShopForm
            shop={form === 'edit' ? shop : undefined}
            onSaved={onSaved}
          />
        </Dialog>
      )}
    </>
  )
}
