import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { productsApi, shopsApi } from '../../api/endpoints'

export function useLocations() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: shopsApi.locations,
    staleTime: Infinity, // the list almost never changes
  })
}

export function useShops() {
  return useQuery({ queryKey: ['shops'], queryFn: shopsApi.list })
}

export function useProducts(shopId: string) {
  return useQuery({
    queryKey: ['products', shopId],
    queryFn: () => productsApi.list(shopId),
    refetchInterval: 20_000, // orders lower the stock
  })
}

/** Sends any shop or product change, then reloads what is on screen. */
export function useSave<Input, Result>(
  save: (input: Input) => Promise<Result>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
