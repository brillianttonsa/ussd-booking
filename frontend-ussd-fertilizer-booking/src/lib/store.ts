import { useSyncExternalStore } from 'react'

/**
 * A value kept in localStorage: it survives a refresh, is shared between open
 * tabs, and re-renders every component that uses it.
 */
export function createStore<T>(key: string, parse: (saved: unknown) => T) {
  const listeners = new Set<() => void>()

  function read(): T {
    try {
      return parse(JSON.parse(localStorage.getItem(key) ?? 'null'))
    } catch {
      return parse(null)
    }
  }

  let current = read()

  function update(value: T) {
    current = value
    listeners.forEach((listener) => listener())
  }

  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) update(read())
  })

  const get = () => current

  function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  function set(value: T) {
    localStorage.setItem(key, JSON.stringify(value))
    update(value)
  }

  return { get, set, subscribe, use: () => useSyncExternalStore(subscribe, get) }
}
