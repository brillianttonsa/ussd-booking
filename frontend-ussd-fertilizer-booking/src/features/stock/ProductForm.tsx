import type { FormEvent } from 'react'
import type { ProductInput } from '../../api/endpoints'
import { productsApi } from '../../api/endpoints'
import type { Product } from '../../api/types'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { ErrorText } from '../../components/Notice'
import { useI18n } from '../../i18n'
import { changedFields } from '../../lib/changes'
import { useSave } from './useStock'

interface Props {
  shopId: string
  /** The product to edit; leave out to add a new one. */
  product?: Product
  onSaved: () => void
}

export function ProductForm({ shopId, product, onSaved }: Props) {
  const { t } = useI18n()
  const save = useSave(async (input: ProductInput) => {
    if (!product) return productsApi.create(shopId, input)
    const { name, priceTzs, quantity } = product
    const changes = changedFields({ name, priceTzs, quantity }, input)
    if (Object.keys(changes).length === 0) return product
    return productsApi.update(shopId, product.id, changes)
  })

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    save.mutate(
      {
        name: String(data.get('name')).trim(),
        priceTzs: Number(data.get('priceTzs')),
        quantity: Number(data.get('quantity')),
      },
      { onSuccess: onSaved },
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field
        label={t('stock.product')}
        name="name"
        placeholder="UREA 50kg"
        defaultValue={product?.name}
        required
        minLength={2}
        maxLength={40}
      />
      <Field
        label={t('stock.price')}
        name="priceTzs"
        type="number"
        inputMode="numeric"
        min={1}
        max={10_000_000}
        defaultValue={product?.priceTzs}
        required
      />
      <Field
        label={t('stock.quantity')}
        name="quantity"
        type="number"
        inputMode="numeric"
        min={0}
        max={100_000}
        defaultValue={product?.quantity}
        required
        hint={product && t('stock.quantityHint')}
      />
      <ErrorText error={save.error} />
      <Button type="submit" className="w-full" disabled={save.isPending}>
        {t(product ? 'stock.save' : 'stock.add')}
      </Button>
    </form>
  )
}
