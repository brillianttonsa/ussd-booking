import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { CloseAction, OrderFilter } from '../../api/endpoints'
import { ordersApi } from '../../api/endpoints'

/** Farmers order at any time, so what is on screen refreshes by itself. */
export const REFRESH_MS = 20_000

export function useOrders(filter: OrderFilter) {
  return useQuery({
    queryKey: ['orders', 'list', filter],
    queryFn: () => ordersApi.list(filter),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })
}

export function useOrder(orderId: string) {
  return useQuery({
    queryKey: ['orders', 'one', orderId],
    queryFn: () => ordersApi.get(orderId),
  })
}

/** Number of orders waiting to be collected. */
export function usePendingCount(): number {
  const { data } = useQuery({
    queryKey: ['orders', 'pending-count'],
    queryFn: () =>
      ordersApi.list({ status: 'pending', search: '', page: 1, limit: 1 }),
    refetchInterval: REFRESH_MS,
    refetchIntervalInBackground: true, // keeps the tab title up to date
  })
  return data?.total ?? 0
}

export function useCloseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: CloseAction }) =>
      ordersApi.close(id, action),
    // An order also changes stock, figures and messages. Reload after an error
    // too: the farmer may have cancelled a moment earlier.
    onSettled: () => queryClient.invalidateQueries(),
  })
}
