import type { FormEvent } from 'react'
import { useState } from 'react'
import { productsApi } from '../../api/endpoints'
import type { Product } from '../../api/types'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { ErrorText } from '../../components/Notice'
import { useI18n } from '../../i18n'
import { useSave } from './useStock'

interface Props {
  product: Product
  onSaved: () => void
}

/** Adds a delivery to the stock. Safe while farmers are ordering. */
export function RestockForm({ product, onSaved }: Props) {
  const { t, bags } = useI18n()
  const [added, setAdded] = useState('')
  const save = useSave((quantity: number) =>
    productsApi.restock(product.shopId, product.id, quantity),
  )

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    save.mutate(Number(added), { onSuccess: onSaved })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field
        label={t('stock.delivered')}
        type="number"
        inputMode="numeric"
        min={1}
        max={100_000}
        value={added}
        onChange={(event) => setAdded(event.target.value)}
        required
        autoFocus
        hint={t('stock.deliveredHint', {
          now: bags(product.quantity),
          after: bags(product.quantity + Number(added)),
        })}
      />
      <ErrorText error={save.error} />
      <Button type="submit" className="w-full" disabled={save.isPending}>
        {t('stock.addToStock')}
      </Button>
    </form>
  )
}
