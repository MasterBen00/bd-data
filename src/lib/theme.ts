import { ref } from 'vue'

export type Theme = 'dark' | 'light'
export const theme = ref<Theme>((document.documentElement.dataset.theme as Theme) || 'dark')

export function setTheme(t: Theme) {
  theme.value = t
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#07080d' : '#f5f6fb')
  try {
    localStorage.setItem('bd-data-theme', t)
  } catch {
    /* private mode */
  }
}
