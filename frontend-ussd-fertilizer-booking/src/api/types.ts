/** Shapes returned by the backend. See the backend's docs/API.md. */

export interface Seller {
  id: string
  name: string
  phone: string
  active: boolean
  createdAt: string
}

export interface Session {
  accessToken: string
  seller: Seller
}

export interface Location {
  id: number
  name: string
}

export interface Shop {
  id: string
  name: string
  location: Location
  createdAt: string
}

export interface Product {
  id: string
  shopId: string
  name: string
  /** Bags free to order; bags in pending orders are already taken off. */
  quantity: number
  priceTzs: number
}

export type OrderStatus = 'pending' | 'collected' | 'cancelled' | 'expired'

export interface Order {
  id: string
  reference: string
  status: OrderStatus
  farmerName: string
  farmerPhone: string
  shop: { id: string; name: string }
  productName: string
  quantity: number
  unitPriceTzs: number
  totalTzs: number
  collectBefore: string
  createdAt: string
  updatedAt: string
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface Message {
  id: string
  type: 'placed' | 'collected' | 'cancelled' | 'expired'
  /** simulated = the server is in SMS test mode; nothing was really sent. */
  status: 'queued' | 'sent' | 'failed' | 'simulated'
  phone: string
  body: string
  createdAt: string
  sentAt: string | null
  order: { id: string; reference: string; farmerName: string }
}

export type Period = 7 | 30 | 90

export interface Summary {
  days: Period
  totals: {
    waiting: number
    waitingTzs: number
    placed: number
    collected: number
    collectedTzs: number
    /** Orders cancelled or not collected in time. */
    missed: number
  }
  /** One entry per day, oldest first. */
  daily: { date: string; placed: number; collectedTzs: number }[]
  topProducts: { name: string; bags: number; totalTzs: number }[]
  lowStock: {
    productId: string
    name: string
    quantity: number
    shop: { id: string; name: string }
  }[]
}
