import type { FormEvent } from 'react'
import type { ShopInput } from '../../api/endpoints'
import { shopsApi } from '../../api/endpoints'
import type { Shop } from '../../api/types'
import { Button } from '../../components/Button'
import { Field, SelectField } from '../../components/Field'
import { ErrorText } from '../../components/Notice'
import { useI18n } from '../../i18n'
import { useLocations, useSave } from './useStock'

interface Props {
  /** The shop to edit; leave out to create a new one. */
  shop?: Shop
  onSaved: (shop: Shop) => void
}

export function ShopForm({ shop, onSaved }: Props) {
  const { t } = useI18n()
  const locations = useLocations()
  const save = useSave((input: ShopInput) =>
    shop ? shopsApi.update(shop.id, input) : shopsApi.create(input),
  )

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    save.mutate(
      {
        name: String(data.get('name')),
        locationId: Number(data.get('locationId')),
      },
      { onSuccess: onSaved },
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 text-left text-ink">
      <Field
        label={t('stock.shopName')}
        name="name"
        defaultValue={shop?.name}
        required
        minLength={2}
        maxLength={40}
        hint={t('stock.shopNameHint')}
      />
      <SelectField
        // Redraw when the list arrives, so the saved location is selected.
        key={locations.data ? 'ready' : 'loading'}
        label={t('stock.location')}
        name="locationId"
        defaultValue={shop?.location.id ?? ''}
        required
      >
        <option value="" disabled>
          {t(locations.isPending ? 'common.loading' : 'stock.chooseLocation')}
        </option>
        {locations.data?.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))}
      </SelectField>
      <ErrorText error={save.error ?? locations.error} />
      <Button type="submit" className="w-full" disabled={save.isPending}>
        {t(shop ? 'stock.saveShop' : 'stock.createShop')}
      </Button>
    </form>
  )
}
