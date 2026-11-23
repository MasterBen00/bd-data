<script setup lang="ts">
import { lang, t } from '../lib/i18n'
import { setTheme, theme } from '../lib/theme'
</script>

<template>
  <div class="flex items-center gap-2">
    <div class="seg" role="group" :aria-label="t('language')">
      <button type="button" lang="en" :aria-pressed="lang === 'en'" @click="lang = 'en'">EN</button>
      <button type="button" lang="bn" :aria-pressed="lang === 'bn'" class="!font-[Hind_Siliguri] !text-[0.8rem] !tracking-normal" @click="lang = 'bn'">বাং</button>
    </div>
    <button
      type="button"
      class="btn btn-ghost btn-sm !px-3"
      :aria-label="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
      :title="theme === 'dark' ? t('light') : t('dark')"
      @click="setTheme(theme === 'dark' ? 'light' : 'dark')"
    >
      <svg v-if="theme === 'dark'" viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg v-else viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
      </svg>
    </button>
  </div>
</template>
