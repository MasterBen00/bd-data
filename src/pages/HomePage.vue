<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import type { CountryCode } from '../../shared/countries'
import { formatDate, formatNumber, formatValue } from '../../shared/format'
import { latestFuel } from '../../shared/fuel'
import { FUEL_NAMES } from '../../shared/fuel'
import { INDICATOR_BY_ID, INDICATORS, TOPICS } from '../../shared/indicators'
import { valueAt, type IndicatorData } from '../../shared/transform'
import fuelData from '../../data/fuel-prices.json'
import type { FuelDataset } from '../../shared/fuel'
import { indicatorOption } from '../charts/indicatorChart'
import EChart from '../components/EChart.vue'
import StatCard from '../components/StatCard.vue'
import { getIndicator, getSummary, NotReady, type Summary } from '../lib/api'
import { digits, lang, t, tl, yr } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
import { useNarrow, usePalette } from '../lib/useChart'

usePageTitle(() => null)

const HEADLINE = ['population', 'gdp', 'gdp-per-capita', 'remittances', 'inflation', 'exchange-rate', 'internet-users', 'life-expectancy']

const summary = ref<Summary | null>(null)
const failed = ref(false)
const stories = shallowRef<Record<string, IndicatorData>>({})
const pal = usePalette()
const narrow = useNarrow()

onMounted(async () => {
  try {
    summary.value = await getSummary()
  } catch (e) {
    failed.value = !(e instanceof NotReady) // empty DB: the cards say so themselves
  }
  const ids = ['remittances', 'gdp-per-capita', 'exchange-rate']
  const got = await Promise.allSettled(ids.map((id) => getIndicator(id)))
  stories.value = Object.fromEntries(got.flatMap((r, i) => (r.status === 'fulfilled' ? [[ids[i], r.value]] : [])))
})

const byId = computed(() => Object.fromEntries((summary.value?.items ?? []).map((i) => [i.id, i])))
const fuel = latestFuel((fuelData as FuelDataset).entries).filter((f) => f.latest && ['octane', 'diesel', 'lpg'].includes(f.product))

const since = (d: IndicatorData, from: number): IndicatorData => ({
  ...d,
  series: Object.fromEntries(Object.entries(d.series).map(([k, s]) => [k, s!.filter(([y]) => y >= from)])),
})

interface Story {
  id: string
  title: string
  dek: string
  option: Record<string, unknown>
}

const storyCards = computed<Story[]>(() => {
  const out: Story[] = []
  const L = lang.value
  const s = stories.value
  const base = { lang: L, pal: pal.value, narrow: narrow.value, plotHeight: 190 }
  const r = s.remittances
  if (r?.series.BGD?.length) {
    const ind = INDICATOR_BY_ID.remittances
    const [y, v] = r.series.BGD[r.series.BGD.length - 1]
    const prev = valueAt(r.series.BGD, y - 1)
    const amount = formatValue(v, 'usd', L)
    const growth = prev && v > prev ? formatNumber(((v - prev) / prev) * 100, L, 0) + '%' : null
    out.push({
      id: 'remittances',
      title: L === 'bn' ? `${yr(y)} সালে প্রবাসী আয় ${amount}` : `Remittances hit ${amount} in ${y}`,
      dek:
        L === 'bn'
          ? `বিদেশে কর্মরত বাংলাদেশিরা ${yr(y)} সালে দেশে ${amount} পাঠিয়েছেন${growth ? `, আগের বছরের চেয়ে ${growth} বেশি` : ''}।`
          : `Bangladeshis working abroad sent home ${amount} in ${y}${growth ? `, ${growth} more than the year before` : ''}.`,
      option: indicatorOption({ ...base, ind, data: since(r, 1990), countries: [], range: 'all' }),
    })
  }
  const g = s['gdp-per-capita']
  if (g?.series.BGD?.length) {
    const ind = INDICATOR_BY_ID['gdp-per-capita']
    const bd = g.series.BGD
    const v90 = valueAt(bd, 1990)
    const [y, v] = bd[bd.length - 1]
    const fold = v90 ? formatNumber(v / v90, L, 1) : null
    const peers: CountryCode[] = ['IND', 'PAK', 'VNM']
    out.push({
      id: 'gdp-per-capita',
      title: L === 'bn' ? '১৯৯০ থেকে মাথাপিছু জিডিপি' : 'GDP per capita since 1990',
      dek:
        L === 'bn'
          ? `১৯৯০ সালে ${formatValue(v90, 'usd_pc', L)} থেকে ${yr(y)} সালে ${formatValue(v, 'usd_pc', L)}${fold ? `, প্রায় ${fold} গুণ` : ''} (চলতি ডলারে)। ভারত, পাকিস্তান ও ভিয়েতনামের সঙ্গে তুলনা।`
          : `From ${formatValue(v90, 'usd_pc', L)} in 1990 to ${formatValue(v, 'usd_pc', L)} in ${y}${fold ? `, about ${fold} times as much` : ''} (current dollars). Shown against India, Pakistan and Vietnam.`,
      option: indicatorOption({ ...base, ind, data: since(g, 1990), countries: peers, range: 'all' }),
    })
  }
  const e = s['exchange-rate']
  if (e?.series.BGD?.length) {
    const ind = INDICATOR_BY_ID['exchange-rate']
    const bd = e.series.BGD
    const [y0, v0] = bd[0]
    const [y, v] = bd[bd.length - 1]
    const v90 = valueAt(bd, 1990)
    out.push({
      id: 'exchange-rate',
      title: L === 'bn' ? 'টাকা বনাম ডলার' : 'Taka vs Dollar',
      dek:
        L === 'bn'
          ? `${yr(y0)} সালে এক ডলারের গড় দাম ছিল ${formatValue(v0, 'bdt_per_usd', L)}${v90 ? `, ১৯৯০ সালে ${formatValue(v90, 'bdt_per_usd', L)}` : ''}, আর ${yr(y)} সালে ${formatValue(v, 'bdt_per_usd', L)} (সরকারি হার, বার্ষিক গড়)।`
          : `One US dollar cost ${formatValue(v0, 'bdt_per_usd', L)} on average in ${y0}${v90 ? `, ${formatValue(v90, 'bdt_per_usd', L)} in 1990` : ''} and ${formatValue(v, 'bdt_per_usd', L)} in ${y} (official rate, annual average).`,
      option: indicatorOption({ ...base, ind, data: e, countries: [], range: 'all' }),
    })
  }
  return out
})

const fx = computed(() => summary.value?.fx ?? null)
</script>

<template>
  <div class="flex flex-col gap-14">
    <!-- hero -->
    <section class="rise grid gap-6 pt-2 lg:grid-cols-[1.3fr_1fr] lg:items-end">
      <div class="flex flex-col gap-5">
        <p class="eyebrow">{{ t('tagline') }}</p>
        <h1 class="font-display text-[2.5rem] leading-[1.02] font-bold tracking-tight sm:text-6xl">
          <span>{{ t('heroTitle').split(',')[0] }},</span>
          <span class="text-gradient">{{ t('heroTitle').split(',').slice(1).join(',') }}</span>
        </h1>
        <p class="max-w-2xl text-base text-muted sm:text-lg">{{ t('heroBody') }}</p>
        <div class="flex flex-wrap gap-3">
          <RouterLink to="/topic/economy" class="btn btn-primary">{{ t('explore') }}</RouterLink>
          <RouterLink to="/compare" class="btn btn-ghost">{{ t('compare') }}</RouterLink>
        </div>
      </div>
      <!-- today -->
      <div class="card card-glow grid grid-cols-2 gap-px overflow-hidden !bg-line p-0">
        <RouterLink to="/fx" class="flex flex-col gap-1 bg-surface p-5 transition-colors hover:bg-surface-2">
          <span class="eyebrow">{{ lang === 'bn' ? 'আজ ১ ডলার' : 'US$1 today' }}</span>
          <span class="font-display text-2xl font-semibold tabular sm:text-3xl">{{ fx ? formatValue(fx.rates.USD, 'bdt_per_usd', lang) : '–' }}</span>
          <span class="text-xs text-faint">{{ fx ? formatDate(fx.date, lang) : t('loading') }}</span>
        </RouterLink>
        <RouterLink to="/fx" class="flex flex-col gap-1 bg-surface p-5 transition-colors hover:bg-surface-2">
          <span class="eyebrow">{{ lang === 'bn' ? '১ রিয়াল (সৌদি)' : '1 Saudi riyal' }}</span>
          <span class="font-display text-2xl font-semibold tabular sm:text-3xl">{{ fx ? formatValue(fx.rates.SAR, 'bdt_per_usd', lang) : '–' }}</span>
          <span class="text-xs text-faint">{{ fx?.provider ?? '' }}</span>
        </RouterLink>
        <RouterLink v-for="f in fuel" :key="f.product" to="/fuel" class="flex flex-col gap-1 bg-surface p-5 transition-colors hover:bg-surface-2">
          <span class="eyebrow">{{ tl(FUEL_NAMES[f.product]) }} · {{ f.product === 'lpg' ? t('perKg') : t('perLitre') }}</span>
          <span class="font-display text-2xl font-semibold tabular sm:text-3xl">{{ formatValue(f.latest!.price, 'bdt_per_usd', lang) }}</span>
          <span class="text-xs text-faint">{{ lang === 'bn' ? `${formatDate(f.latest!.date, lang)} থেকে` : `since ${formatDate(f.latest!.date, lang)}` }}</span>
        </RouterLink>
        <RouterLink to="/sources" class="flex flex-col justify-center gap-1 bg-surface p-5 text-xs text-muted transition-colors hover:bg-surface-2">
          <span>{{ lang === 'bn' ? 'প্রতিটি সংখ্যার সূত্র দেখুন →' : 'Where every number comes from →' }}</span>
        </RouterLink>
      </div>
    </section>

    <!-- stat cards -->
    <section class="flex flex-col gap-5">
      <div class="flex items-end justify-between gap-4">
        <h2 class="font-display text-2xl font-semibold tracking-tight">{{ t('headlines') }}</h2>
        <span class="eyebrow hidden sm:block">World Bank · WDI</span>
      </div>
      <p v-if="failed" class="text-sm text-muted">{{ t('loadError') }}</p>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard v-for="id in HEADLINE" :key="id" :ind="INDICATOR_BY_ID[id]" :item="byId[id]" />
      </div>
    </section>

    <!-- stories -->
    <section v-if="storyCards.length" class="flex flex-col gap-5">
      <h2 class="font-display text-2xl font-semibold tracking-tight">{{ t('featured') }}</h2>
      <div class="grid gap-4 lg:grid-cols-3">
        <article v-for="s in storyCards" :key="s.id" class="card flex flex-col gap-3 p-5 sm:p-6">
          <p class="eyebrow">{{ tl(INDICATOR_BY_ID[s.id].short) }}</p>
          <h3 class="font-display text-xl leading-snug font-semibold tracking-tight">{{ s.title }}</h3>
          <p class="text-sm text-muted">{{ s.dek }}</p>
          <EChart :option="s.option" height="220px" :label="s.title" />
          <RouterLink :to="`/indicator/${s.id}`" class="mt-auto self-start text-sm font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-signal">
            {{ t('readChart') }} →
          </RouterLink>
        </article>
      </div>
    </section>

    <!-- topics -->
    <section class="flex flex-col gap-5">
      <h2 class="font-display text-2xl font-semibold tracking-tight">{{ t('topics') }}</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <RouterLink v-for="tp in TOPICS" :key="tp.id" :to="`/topic/${tp.id}`" class="card flex flex-col gap-2 p-5 transition-colors hover:border-line-strong">
          <span class="font-display text-lg font-semibold">{{ tl(tp.name) }}</span>
          <span class="text-sm text-muted">{{ tl(tp.blurb) }}</span>
          <span class="eyebrow mt-auto pt-2">{{ digits(INDICATORS.filter((i) => i.topic === tp.id).length) }} {{ t('indicators') }}</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
