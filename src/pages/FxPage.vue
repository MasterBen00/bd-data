<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { formatDate, formatNumber } from '../../shared/format'
import { INDICATOR_BY_ID } from '../../shared/indicators'
import type { IndicatorData } from '../../shared/transform'
import { isoDateLabel } from '../charts/indicatorChart'
import { buildOption } from '../charts/options'
import EChart from '../components/EChart.vue'
import IndicatorChart from '../components/IndicatorChart.vue'
import { getFx, getIndicator, type FxData } from '../lib/api'
import { lang, t } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
import { usePalette } from '../lib/useChart'

usePageTitle(() => t('exchangeRates'))

const NAMES: Record<string, { en: string; bn: string }> = {
  USD: { en: 'US dollar', bn: 'মার্কিন ডলার' },
  EUR: { en: 'Euro', bn: 'ইউরো' },
  GBP: { en: 'British pound', bn: 'ব্রিটিশ পাউন্ড' },
  INR: { en: 'Indian rupee', bn: 'ভারতীয় রুপি' },
  SAR: { en: 'Saudi riyal', bn: 'সৌদি রিয়াল' },
  AED: { en: 'UAE dirham', bn: 'আমিরাতি দিরহাম' },
  MYR: { en: 'Malaysian ringgit', bn: 'মালয়েশিয়ান রিঙ্গিত' },
}

const fx = shallowRef<FxData | null>(null)
const annual = shallowRef<IndicatorData | null>(null)
const failed = ref(false)
const cur = ref('USD')
const pal = usePalette()

onMounted(async () => {
  const [a, b] = await Promise.allSettled([getFx(), getIndicator('exchange-rate')])
  if (a.status === 'fulfilled') fx.value = a.value
  else failed.value = true
  if (b.status === 'fulfilled') annual.value = b.value
})

const rate = (v: number) => formatNumber(v, lang.value, v < 10 ? 4 : 2)
const days = computed(() => fx.value?.series[cur.value]?.length ?? 0)

const option = computed(() => {
  const s = fx.value?.series[cur.value] ?? []
  if (!s.length) return null
  return buildOption({
    kind: 'area',
    series: [{ key: cur.value, label: `${cur.value}/BDT`, color: pal.value.country.BGD, data: s, primary: true }],
    x: 'time',
    lang: lang.value,
    pal: pal.value,
    format: (v) => `${rate(v)} ${lang.value === 'bn' ? 'টাকা' : 'BDT'}`,
    axisFormat: (v) => formatNumber(v, lang.value, cur.value === 'INR' ? 2 : 1),
    xFormat: (v) => isoDateLabel(v, lang.value, false),
    tooltipTitle: (x) => isoDateLabel(x, lang.value),
    endLabels: false,
  })
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="rise flex flex-col gap-3">
      <nav class="eyebrow flex gap-2" aria-label="Breadcrumb">
        <RouterLink to="/topic/money" class="hover:text-fg">{{ lang === 'bn' ? 'টাকা ও দাম' : 'Money & Prices' }}</RouterLink>
      </nav>
      <h1 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">{{ t('exchangeRates') }}</h1>
      <p class="max-w-3xl text-base text-muted">
        {{
          lang === 'bn'
            ? 'এক একক বিদেশি মুদ্রায় কত টাকা। দৈনিক হার প্রতিদিন একবার সংগ্রহ করে আমাদের নিজস্ব ডেটাবেসে রাখা হয়, তাই এই সিরিজ দিনে দিনে বড় হয়। এগুলো বাজারের মধ্যহার, বাংলাদেশ ব্যাংকের আনুষ্ঠানিক হার নয়।'
            : 'Taka for one unit of each currency. Daily rates are collected once a day into our own database, so this series grows day by day. They are market mid-rates from an aggregator, not Bangladesh Bank’s official rate.'
        }}
      </p>
    </header>

    <section class="card flex flex-col gap-4 p-4 sm:p-6">
      <div class="flex flex-wrap items-end justify-between gap-2">
        <h2 class="font-display text-xl font-semibold">{{ t('dailySeries') }}</h2>
        <span v-if="fx?.latest" class="eyebrow">{{ formatDate(fx.latest.date, lang) }}</span>
      </div>
      <p v-if="failed" class="text-sm text-muted">{{ t('noData') }}</p>
      <div v-if="fx?.latest" class="scroll-thin overflow-x-auto">
        <table class="w-full text-sm tabular">
          <thead class="text-left">
            <tr>
              <th class="eyebrow py-2 pr-4">{{ t('currency') }}</th>
              <th class="eyebrow py-2 pr-4 text-right">{{ t('takaPer') }}</th>
              <th class="eyebrow py-2 text-right">{{ t('change') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line border-t border-line">
            <tr
              v-for="c in fx.currencies"
              :key="c"
              class="cursor-pointer transition-colors hover:bg-surface-2"
              :class="{ 'bg-surface-2': c === cur }"
              @click="cur = c"
            >
              <td class="py-2.5 pr-4">
                <button type="button" class="flex items-center gap-2 text-left" :aria-pressed="c === cur" @click.stop="cur = c">
                  <span class="font-mono text-xs text-faint">{{ c }}</span> {{ NAMES[c][lang] }}
                </button>
              </td>
              <td class="py-2.5 pr-4 text-right font-mono">{{ rate(fx.latest.rates[c]) }}</td>
              <td class="py-2.5 text-right font-mono text-xs text-muted">
                <template v-if="fx.latest.prev[c]">
                  {{ fx.latest.rates[c] - fx.latest.prev[c] >= 0 ? '+' : '−' }}{{ rate(Math.abs(fx.latest.rates[c] - fx.latest.prev[c])) }}
                </template>
                <template v-else>–</template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="option" class="flex flex-col gap-2">
        <p class="text-sm text-muted">
          {{ cur }} · {{ lang === 'bn' ? `${formatNumber(days, lang)} দিনের তথ্য` : `${days} day${days === 1 ? '' : 's'} collected so far` }}
        </p>
        <EChart :option="option" height="300px" :label="`${cur}/BDT`" />
      </div>
      <p class="prose-data border-t border-line pt-4 text-xs text-muted">
        <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a>
        (open.er-api.com, {{ lang === 'bn' ? 'দিনে একবার হালনাগাদ, মার্কিন ডলার ভিত্তি থেকে ক্রস রেট' : 'updated once a day; cross rates computed from its US dollar base' }}).
      </p>
    </section>

    <section class="card flex flex-col gap-4 p-4 sm:p-6">
      <h2 class="font-display text-xl font-semibold">{{ t('annualOfficial') }}</h2>
      <IndicatorChart v-if="annual" :ind="INDICATOR_BY_ID['exchange-rate']" :data="annual" :sync-url="false" height="340px" />
      <div v-else class="h-80 animate-pulse rounded-2xl bg-surface-2/60" />
    </section>
  </div>
</template>
