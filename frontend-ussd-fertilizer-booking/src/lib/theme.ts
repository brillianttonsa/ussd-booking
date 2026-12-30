import { createStore } from './store'

export type Theme = 'light' | 'dark'

/** Follows the device until the seller picks a theme. */
export const themeStore = createStore<Theme>('mbolea.theme', (saved) => {
  if (saved === 'light' || saved === 'dark') return saved
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
})

/** Puts the theme on <html>; index.css holds the colors of each theme. */
export function applyTheme() {
  document.documentElement.dataset.theme = themeStore.get()
}
