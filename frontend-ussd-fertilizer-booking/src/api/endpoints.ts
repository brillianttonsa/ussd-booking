import { api } from './client'
import type {
  Location,
  Message,
  Order,
  OrderStatus,
  Page,
  Period,
  Product,
  Session,
  Shop,
  Summary,
} from './types'

/**
 * Every backend call the dashboard makes, in one place. Pages never write a
 * URL themselves. Full documentation: the backend's docs/API.md.
 */

// ---- Accounts ---------------------------------------------------------------

export interface Credentials {
  phone: string
  password: string
}

export const authApi = {
  login: (body: Credentials) =>
    api<Session>('/auth/login', { method: 'POST', body }),
  register: (body: Credentials & { name: string }) =>
    api<Session>('/auth/register', { method: 'POST', body }),
}

// ---- Shops and products -----------------------------------------------------

export interface ShopInput {
  name: string
  locationId: number
}

export interface ProductInput {
  name: string
  priceTzs: number
  quantity: number
}

export const shopsApi = {
  locations: () => api<Location[]>('/locations'),
  list: () => api<Shop[]>('/shops'),
  create: (body: ShopInput) => api<Shop>('/shops', { method: 'POST', body }),
  update: (shopId: string, body: ShopInput) =>
    api<Shop>(`/shops/${shopId}`, { method: 'PATCH', body }),
}

export const productsApi = {
  list: (shopId: string) => api<Product[]>(`/shops/${shopId}/products`),
  create: (shopId: string, body: ProductInput) =>
    api<Product>(`/shops/${shopId}/products`, { method: 'POST', body }),
  update: (shopId: string, productId: string, body: Partial<ProductInput>) =>
    api<Product>(`/shops/${shopId}/products/${productId}`, {
      method: 'PATCH',
      body,
    }),
  /** Adds delivered bags to whatever is in stock right now. */
  restock: (shopId: string, productId: string, quantity: number) =>
    api<Product>(`/shops/${shopId}/products/${productId}/restock`, {
      method: 'POST',
      body: { quantity },
    }),
}

// ---- Orders -----------------------------------------------------------------

export interface OrderFilter {
  /** Empty means every status. */
  status: OrderStatus | ''
  /** Part of the reference, farmer name or phone. */
  search: string
  page: number
  limit?: number
}

export type CloseAction = 'collect' | 'cancel'

export const ordersApi = {
  list: ({ status, search, page, limit = 20 }: OrderFilter) => {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    })
    if (status) query.set('status', status)
    if (search) query.set('search', search)
    return api<Page<Order>>(`/orders?${query}`)
  },
  get: (orderId: string) => api<Order>(`/orders/${orderId}`),
  close: (orderId: string, action: CloseAction) =>
    api<Order>(`/orders/${orderId}/${action}`, { method: 'POST' }),
}

// ---- Dashboard and SMS ------------------------------------------------------

export const reportsApi = {
  summary: (days: Period) => api<Summary>(`/reports/summary?days=${days}`),
}

export const messagesApi = {
  list: (page: number) => api<Page<Message>>(`/notifications?page=${page}`),
}
