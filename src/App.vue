<script setup lang="ts">
import { TOPICS } from '../shared/indicators'
import LogoMark from './components/LogoMark.vue'
import Toggles from './components/Toggles.vue'
import { t, tl } from './lib/i18n'
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="sticky top-0 z-30 border-b border-line bg-ink/75 backdrop-blur-xl">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <RouterLink to="/" class="flex items-center gap-2.5" :aria-label="t('home')">
          <LogoMark class="size-8 shrink-0" />
          <span class="font-display text-[1.0625rem] leading-tight font-semibold tracking-tight whitespace-nowrap max-[400px]:text-[0.95rem] max-[350px]:hidden">{{ t('siteName') }}</span>
        </RouterLink>
        <Toggles />
      </div>
      <nav class="scroll-thin mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 sm:px-5" aria-label="Main">
        <RouterLink
          v-for="tp in TOPICS"
          :key="tp.id"
          :to="`/topic/${tp.id}`"
          class="shrink-0 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-fg"
          active-class="!text-fg bg-surface-2"
          >{{ tl(tp.name) }}</RouterLink
        >
        <span class="mx-1 my-2 w-px shrink-0 bg-line" aria-hidden="true" />
        <RouterLink to="/fuel" class="shrink-0 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-fg" active-class="!text-fg bg-surface-2">{{ t('fuelPrices') }}</RouterLink>
        <RouterLink to="/fx" class="shrink-0 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-fg" active-class="!text-fg bg-surface-2">{{ t('exchangeRates') }}</RouterLink>
        <RouterLink to="/compare" class="shrink-0 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-fg" active-class="!text-fg bg-surface-2">{{ t('compare') }}</RouterLink>
        <RouterLink to="/sources" class="shrink-0 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-fg" active-class="!text-fg bg-surface-2">{{ t('sources') }}</RouterLink>
      </nav>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <RouterView />
    </main>

    <footer class="border-t border-line">
      <div class="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div class="flex items-center gap-2.5">
          <LogoMark class="size-6" />
          <span>
            {{ t('madeBy') }}
            <a href="https://baniamin.com" class="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-signal">Baniamin Shams</a>
          </span>
        </div>
        <div class="flex max-w-xl flex-col gap-1 sm:text-right">
          <RouterLink to="/sources" class="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-signal">{{ t('dataSources') }}</RouterLink>
          <span class="text-xs">{{ t('wbLicence') }}</span>
        </div>
      </div>
    </footer>
  </div>
</template>
