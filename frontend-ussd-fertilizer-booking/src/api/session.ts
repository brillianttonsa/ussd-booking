import { createStore } from '../lib/store'
import type { Session } from './types'

/** The signed-in seller, or null. */
const store = createStore<Session | null>(
  'mbolea.session',
  (saved) => saved as Session | null,
)

export const getSession = store.get
export const setSession = store.set
export const useSession = store.use
