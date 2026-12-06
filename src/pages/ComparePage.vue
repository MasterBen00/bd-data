<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { COUNTRIES, COUNTRY_NAMES, isCountry, type CountryCode } from '../../shared/countries'
import { formatNumber, formatValue, formatYear } from '../../shared/format'
import { INDICATOR_BY_ID, INDICATORS, TOPICS, type Indicator } from '../../shared/indicators'
import { revisionDate } from '../../shared/revisions'
import {
  alignByYear,
  filterRange,
  indexTo100,
  isRange,
  latestYearOf,
  rangeStart,
  RANGES,
  seriesToCsv,
  type IndicatorData,
  type RangeKey,
  type Series,
} from '../../shared/transform'
import { buildOption, type ChartSeries } from '../charts/options'
import EChart from '../components/EChart.vue'
import { getIndicator } from '../lib/api'
import { copyText, downloadText } from '../lib/download'
import { lang, t, tl, yr } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
import { useNarrow, usePalette } from '../lib/useChart'

usePageTitle(() => t('compare'))

type Mode = 'countries' | 'indicators'
type Display = 'actual' | 'indexed' | 'dual'

const route = useRoute()
const router = useRouter()
const pal = usePalette()
const narrow = useNarrow()
const q = route.query
const str = (v: unknown) => (typeof v === 'string' ? v : '')

const mode = ref<Mode>(q.mode === 'indicators' ? 'indicators' : 'countries')
const indicatorId = ref(INDICATOR_BY_ID[str(q.ind)]?.peers ? str(q.ind) : 'gdp-per-capita')
const countries = ref<CountryCode[]>(
  (str(q.c) ? str(q.c).split(',').filter(isCountry) : ['BGD', 'IND', 'VNM']).slice(0, 3) as CountryCode[],
)
const indicatorIds = ref<string[]>(
  (str(q.i) ? str(q.i).split(',').filter((x) => INDICATOR_BY_ID[x]) : ['remittances', 'exports']).slice(0, 3),
)
const country = ref<CountryCode>(isCountry(str(q.country)) ? (str(q.country) as CountryCode) : 'BGD')
const display = ref<Display>((['actual', 'indexed', 'dual'] as const).find((d) => d === q.display) ?? 'actual')
const range = ref<RangeKey>(isRange(q.range) ? q.range : 'all')

const loaded = shallowRef<Record<string, IndicatorData>>({})
const failed = ref(new Set<string>())
const pending = ref(new Set<string>())

const neededIds = computed(() => (mode.value === 'countries' ? [indicatorId.value] : indicatorIds.value))
const failedSelection = computed(() => neededIds.value.filter((id) => failed.value.has(id)))
const loadingSelection = computed(() => neededIds.value.some((id) => pending.value.has(id)))

async function loadIndicators(ids: string[]) {
  await Promise.all(ids.map(async (id) => {
    if (loaded.value[id] || pending.value.has(id)) return
    pending.value.add(id)
    failed.value.delete(id)
    try {
      const data = await getIndicator(id)
      loaded.value = { ...loaded.value, [id]: data }
    } catch {
      failed.value.add(id)
    } finally {
      pending.value.delete(id)
    }
  }))
}
watch(neededIds, loadIndicators, { immediate: true })

// Units must match for "actual" on one axis; dual axis needs exactly two series.
const units = computed(() => [...new Set(indicatorIds.value.map((i) => INDICATOR_BY_ID[i].unit))])
const canActual = computed(() => mode.value === 'countries' || units.value.length === 1)
const canDual = computed(() => mode.value === 'indicators' && indicatorIds.value.length === 2 && units.value.length === 2)
watch([canActual, canDual], () => {
  if (display.value === 'actual' && !canActual.value) display.value = canDual.value ? 'dual' : 'indexed'
  if (display.value === 'dual' && !canDual.value) display.value = canActual.value ? 'actual' : 'indexed'
}, { immediate: true })

watch([mode, indicatorId, countries, indicatorIds, country, display, range], () => {
  const query: Record<string, string> = { mode: mode.value, display: display.value, range: range.value }
  if (mode.value === 'countries') Object.assign(query, { ind: indicatorId.value, c: countries.value.join(',') })
  else Object.assign(query, { i: indicatorIds.value.join(','), country: country.value })
  router.replace({ query })
})

interface Line {
  key: string
  label: string
  color: string
  ind: Indicator
  series: Series
}

const lines = computed<Line[]>(() => {
  if (mode.value === 'countries') {
    const d = loaded.value[indicatorId.value]
    if (!d) return []
    const ind = INDICATOR_BY_ID[indicatorId.value]
    return countries.value
      .filter((c) => d.series[c]?.length)
      .map((c) => ({ key: c, label: COUNTRY_NAMES[c][lang.value], color: pal.value.country[c], ind, series: d.series[c]! }))
  }
  return indicatorIds.value
    .filter((id) => loaded.value[id]?.series[country.value]?.length)
    .map((id, i) => ({
      key: id,
      label: tl(INDICATOR_BY_ID[id].short),
      color: pal.value.series[i],
      ind: INDICATOR_BY_ID[id],
      series: loaded.value[id].series[country.value]!,
    }))
})

/** Windowed (and, if chosen, indexed) series. */
const shaped = computed(() => {
  const raw: Record<string, Series> = Object.fromEntries(lines.value.map((l) => [l.key, l.series]))
  const latest = latestYearOf(raw as never)
  const from = rangeStart(range.value, latest)
  const win = Object.fromEntries(Object.entries(raw).map(([k, s]) => [k, filterRange(s, from)]))
  if (display.value === 'indexed') return indexTo100(win)
  return { baseYear: null, series: win }
})

const option = computed(() => {
  const s = shaped.value.series
  const cs: ChartSeries[] = lines.value
    .filter((l) => s[l.key]?.length)
    .map((l, i) => ({
      key: l.key,
      label: l.label,
      color: l.color,
      data: s[l.key],
      primary: mode.value === 'countries' ? l.key === 'BGD' : i === 0,
      dashed: l.key === 'SAS',
      yAxisIndex: display.value === 'dual' && i === 1 ? 1 : 0,
    }))
  if (!cs.length) return null
  const unitOf = (axis: 0 | 1) => (display.value === 'dual' ? lines.value[axis].ind.unit : lines.value[0].ind.unit)
  const fmt = (v: number, axis: 0 | 1, short: boolean) =>
    display.value === 'indexed' ? formatNumber(v, lang.value, short ? 0 : 1) : formatValue(v, unitOf(axis), lang.value, short ? { short: true } : {})
  return buildOption({
    kind: 'line',
    series: cs,
    x: 'year',
    lang: lang.value,
    pal: pal.value,
    format: (v, a) => fmt(v, a, false),
    axisFormat: (v, a) => fmt(v, a, true),
    xFormat: (v) => formatYear(v, lang.value),
    tooltipTitle: (x) => formatYear(x, lang.value),
    endLabels: !narrow.value && display.value !== 'dual',
    dualAxis: display.value === 'dual',
    refLine: display.value === 'indexed' ? 100 : undefined,
    plotHeight: 400,
  })
})

function csv() {
  const labels = Object.fromEntries(lines.value.map((l) => [l.key, mode.value === 'countries' ? COUNTRY_NAMES[l.key as CountryCode].en : `${l.ind.name.en} [${l.ind.code}]`]))
  const comments = [
    mode.value === 'countries' ? `${INDICATOR_BY_ID[indicatorId.value].name.en} (World Bank code ${INDICATOR_BY_ID[indicatorId.value].code})` : `Country: ${COUNTRY_NAMES[country.value].en}`,
    display.value === 'indexed' ? `Indexed: each series = 100 in ${shaped.value.baseYear}` : 'Actual values',
    'Source: World Bank, World Development Indicators (CC BY 4.0), https://data.worldbank.org',
    ...[...new Set(lines.value.map((line) => line.ind.id))]
      .map((id) => `Data revision (${loaded.value[id].code}): ${revisionDate(loaded.value[id])}`),
    `Via Bangladesh in Data, ${location.href}`,
  ]
  downloadText(seriesToCsv(shaped.value.series, labels, comments), `bangladesh-in-data-compare.csv`)
}

const linkCopied = ref(false)
async function share() {
  linkCopied.value = await copyText(location.href)
  setTimeout(() => (linkCopied.value = false), 1500)
}

function toggleCountry(c: CountryCode) {
  if (countries.value.includes(c)) {
    if (countries.value.length > 1) countries.value = countries.value.filter((x) => x !== c)
  } else if (countries.value.length < 3) countries.value = [...countries.value, c]
}
function setIndicator(slot: number, id: string) {
  const next = [...indicatorIds.value]
  if (id === '') next.splice(slot, 1)
  else next[slot] = id
  indicatorIds.value = [...new Set(next)]
}

const grouped = TOPICS.map((tp) => ({ tp, list: INDICATORS.filter((i) => i.topic === tp.id) }))
const peerable = TOPICS.map((tp) => ({ tp, list: INDICATORS.filter((i) => i.topic === tp.id && i.peers) }))
const rangeLabel = (r: RangeKey) => (r === 'all' ? t('all') : lang.value === 'bn' ? `${yr(Number(r.replace('y', '')))} বছর` : r.toUpperCase())
const tableRows = computed(() => alignByYear(shaped.value.series).reverse())
const view = ref<'chart' | 'table'>('chart')
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="rise flex flex-col gap-3">
      <p class="eyebrow">{{ t('compare') }}</p>
      <h1 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">
        {{ lang === 'bn' ? 'যেকোনো দুই-তিনটি জিনিস পাশাপাশি' : 'Any two or three things, side by side' }}
      </h1>
      <p class="max-w-2xl text-base text-muted">
        {{
          lang === 'bn'
            ? 'একটি সূচকে কয়েকটি দেশ, অথবা একটি দেশের কয়েকটি সূচক তুলনা করুন। লিংকটি কপি করলে এই চার্টই খুলবে।'
            : 'Compare one indicator across countries, or several indicators for one country. Copy the link and this exact chart opens for anyone.'
        }}
      </p>
    </header>

    <section class="card flex flex-col gap-5 p-4 sm:p-6">
      <!-- setup -->
      <div class="flex flex-wrap items-center gap-3">
        <div class="seg" role="group" :aria-label="t('mode')">
          <button type="button" :aria-pressed="mode === 'countries'" @click="mode = 'countries'">{{ t('countries') }}</button>
          <button type="button" :aria-pressed="mode === 'indicators'" @click="mode = 'indicators'">{{ t('indicatorsCap') }}</button>
        </div>
        <div class="seg" role="group" :aria-label="t('range')">
          <button v-for="r in RANGES" :key="r" type="button" :aria-pressed="range === r" @click="range = r">{{ rangeLabel(r) }}</button>
        </div>
      </div>

      <div v-if="mode === 'countries'" class="grid gap-4 md:grid-cols-[minmax(0,320px)_1fr]">
        <label class="flex flex-col gap-1.5">
          <span class="eyebrow">{{ t('indicator') }}</span>
          <select v-model="indicatorId" class="field !py-2.5 text-sm">
            <optgroup v-for="g in peerable" :key="g.tp.id" :label="tl(g.tp.name)">
              <option v-for="i in g.list" :key="i.id" :value="i.id">{{ tl(i.short) }}</option>
            </optgroup>
          </select>
        </label>
        <div class="flex flex-col gap-1.5">
          <span class="eyebrow">{{ t('countries') }} · {{ t('pickTwo') }}</span>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="c in COUNTRIES"
              :key="c"
              type="button"
              class="chip chip-toggle"
              :aria-pressed="countries.includes(c)"
              :disabled="!countries.includes(c) && countries.length >= 3"
              @click="toggleCountry(c)"
            >
              <span class="swatch" :style="{ background: pal.country[c] }" />{{ COUNTRY_NAMES[c][lang] }}
            </button>
          </div>
        </div>
      </div>

      <div v-else class="grid gap-4 md:grid-cols-4">
        <label class="flex flex-col gap-1.5">
          <span class="eyebrow">{{ t('country') }}</span>
          <select v-model="country" class="field !py-2.5 text-sm">
            <option v-for="c in COUNTRIES" :key="c" :value="c">{{ COUNTRY_NAMES[c][lang] }}</option>
          </select>
        </label>
        <label v-for="slot in 3" :key="slot" class="flex flex-col gap-1.5">
          <span class="eyebrow flex items-center gap-2">
            <span class="size-2.5 rounded-full" :style="{ background: pal.series[slot - 1] }" />{{ t('indicator') }} {{ yr(slot) }}
          </span>
          <select
            :value="indicatorIds[slot - 1] ?? ''"
            class="field !py-2.5 text-sm"
            :disabled="slot - 1 > indicatorIds.length"
            @change="setIndicator(slot - 1, ($event.target as HTMLSelectElement).value)"
          >
            <option v-if="slot > 2" value="">—</option>
            <optgroup v-for="g in grouped" :key="g.tp.id" :label="tl(g.tp.name)">
              <option v-for="i in g.list" :key="i.id" :value="i.id">{{ tl(i.short) }}</option>
            </optgroup>
          </select>
        </label>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div class="seg" role="group" :aria-label="t('mode')">
          <button type="button" :aria-pressed="display === 'actual'" :disabled="!canActual" :class="{ 'opacity-40': !canActual }" @click="display = 'actual'">{{ t('actual') }}</button>
          <button type="button" :aria-pressed="display === 'indexed'" @click="display = 'indexed'">{{ t('indexed') }}</button>
          <button v-if="mode === 'indicators'" type="button" :aria-pressed="display === 'dual'" :disabled="!canDual" :class="{ 'opacity-40': !canDual }" @click="display = 'dual'">{{ t('dualAxis') }}</button>
        </div>
        <div class="flex flex-wrap gap-2">
          <div class="seg" role="group" aria-label="View">
            <button type="button" :aria-pressed="view === 'chart'" @click="view = 'chart'">{{ t('chart') }}</button>
            <button type="button" :aria-pressed="view === 'table'" @click="view = 'table'">{{ t('table') }}</button>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="!lines.length || loadingSelection || !!failedSelection.length" @click="csv">{{ t('downloadCsv') }}</button>
          <button type="button" class="btn btn-ghost btn-sm" @click="share">{{ linkCopied ? t('copied') : t('share') }}</button>
        </div>
      </div>

      <p v-if="display === 'indexed' && shaped.baseYear" class="text-xs text-muted">
        {{ t('indexNote') }} {{ t('baseYear') }}: <b class="font-mono text-fg">{{ yr(shaped.baseYear) }}</b>
      </p>
      <p v-if="display === 'dual'" class="text-xs text-muted">{{ t('dualNote') }}</p>
      <p v-if="loadingSelection" class="text-sm text-muted" role="status">{{ t('loading') }}</p>
      <div v-if="failedSelection.length" class="flex flex-wrap items-center gap-2 text-sm text-muted">
        <p role="status">{{ t('loadError') }} {{ failedSelection.map((id) => tl(INDICATOR_BY_ID[id].short)).join(', ') }}</p>
        <button type="button" class="btn btn-ghost btn-sm" @click="loadIndicators(failedSelection)">{{ t('retry') }}</button>
      </div>

      <EChart v-show="view === 'chart'" :option="option" height="440px" :label="t('compare')" />
      <div v-if="view === 'table'" class="scroll-thin max-h-[440px] overflow-auto rounded-2xl border border-line">
        <table class="w-full text-sm tabular">
          <thead class="sticky top-0 bg-surface-2 text-left">
            <tr>
              <th class="eyebrow px-4 py-3">{{ t('year') }}</th>
              <th v-for="l in lines" :key="l.key" class="eyebrow px-4 py-3 text-right">{{ l.label }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="r in tableRows" :key="r.year">
              <td class="px-4 py-2 font-mono text-muted">{{ yr(r.year) }}</td>
              <td v-for="l in lines" :key="l.key" class="px-4 py-2 text-right font-mono">
                {{ r.values[l.key] == null ? '–' : display === 'indexed' ? formatNumber(r.values[l.key]!, lang, 1) : formatValue(r.values[l.key], l.ind.unit, lang, { decimals: l.ind.decimals }) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="border-t border-line pt-4 text-xs text-muted">
        {{ t('source') }}: World Bank, World Development Indicators (CC BY 4.0) —
        <span v-for="(l, i) in lines.filter((x, j, a) => a.findIndex((y) => y.ind.id === x.ind.id) === j)" :key="l.ind.id" class="prose-data"
          ><a :href="`https://data.worldbank.org/indicator/${l.ind.code}`" target="_blank" rel="noopener">{{ l.ind.code }}</a
          >{{ i < lines.length - 1 ? ', ' : '' }}</span
        >
      </p>
    </section>
  </div>
</template>
