import { watchEffect } from 'vue'
import { t } from './i18n'

/** Keeps <title> in sync on client-side navigation (the Worker sets it for the first load). */
export function usePageTitle(title: () => string | null) {
  watchEffect(() => {
    const s = title()
    document.title = s ? `${s} | ${t('siteName')}` : t('siteName')
  })
}
