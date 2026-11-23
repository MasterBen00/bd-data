import { computed, onBeforeUnmount, ref } from 'vue'
import { palette } from '../charts/colors'
import { theme } from './theme'

/** True below 640px: charts drop end labels and use the chip legend instead. */
export function useNarrow() {
  const mq = window.matchMedia('(max-width: 639px)')
  const narrow = ref(mq.matches)
  const on = (e: MediaQueryListEvent) => (narrow.value = e.matches)
  mq.addEventListener('change', on)
  onBeforeUnmount(() => mq.removeEventListener('change', on))
  return narrow
}

/** Chart colours for the current theme (recomputed when the theme flips). */
export const usePalette = () =>
  computed(() => {
    void theme.value
    return palette()
  })
