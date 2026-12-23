<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { COUNTRY_NAMES, PEERS, type CountryCode, isCountry } from '../../shared/countries'
import { formatDate, formatValue } from '../../shared/format'
import { eventsFor, eventYear } from '../../shared/events'
import type { Indicator } from '../../shared/indicators'
import { revisionDate } from '../../shared/revisions'
import { alignByYear, isRange, RANGES, seriesToCsv, type IndicatorData, type RangeKey } from '../../shared/transform'
import { indicatorOption, visibleCountries, windowed } from '../charts/indicatorChart'
import { downloadChartPng, downloadText } from '../lib/download'
import { digits, lang, t, tl, yr } from '../lib/i18n'
import { useNarrow, usePalette } from '../lib/useChart'
import EChart from './EChart.vue'
import EmbedDialog from './EmbedDialog.vue'

const props = withDefaults(defineProps<{ ind: Indicator; data: IndicatorData; syncUrl?: boolean; height?: string }>(), {
  syncUrl: true,
  height: '400px',
})

const route = useRoute()
const router = useRouter()
const narrow = useNarrow()
const pal = usePalette()

const qRange = route.query.range
const qCompare = typeof route.query.compare === 'string' ? route.query.compare.split(',').filter(isCountry) : []
const range = ref<RangeKey>(props.syncUrl && isRange(qRange) ? qRange : 'all')
const peers = ref<CountryCode[]>(props.syncUrl ? qCompare.filter((c) => c !== 'BGD') : [])
const view = ref<'chart' | 'table'>('chart')
const embedOpen = ref(false)
const showEvents = ref(false)

watch([range, peers], () => {
  if (!props.syncUrl) return
  const query: Record<string, string> = {}
  if (typeof route.query.revision === 'string') query.revision = route.query.revision
  if (range.value !== 'all') query.range = range.value
  if (peers.value.length) query.compare = peers.value.join(',')
  router.replace({ query })
})

const available = computed(() => PEERS.filter((p) => (props.data.series[p]?.length ?? 0) > 0))
const countries = computed(() => visibleCountries(props.data, props.ind.peers ? peers.value : []))
const win = computed(() => windowed(props.data, countries.value, range.value))
const events = computed(() => eventsFor(props.ind.id, win.value))

function toggle(c: CountryCode) {
  peers.value = peers.value.includes(c) ? peers.value.filter((x) => x !== c) : [...peers.value, c]
}

const option = computed(() =>
  indicatorOption({
    ind: props.ind,
    data: props.data,
    countries: peers.value,
    range: range.value,
    lang: lang.value,
    pal: pal.value,
    narrow: narrow.value,
    plotHeight: parseInt(props.height) - 40,
    markers: showEvents.value ? events.value.map((e, i) => ({ x: eventYear(e), label: digits(i + 1) })) : undefined,
  }),
)

const tableRows = computed(() => alignByYear(win.value).reverse())

const rangeLabel = (r: RangeKey) => (r === 'all' ? t('all') : lang.value === 'bn' ? `${yr(Number(r.replace('y', '')))} বছর` : r.toUpperCase())

const sourceLine = computed(() => {
  const d = props.data
  const updated = d.wbLastUpdated ? formatDate(d.wbLastUpdated, lang.value) : '–'
  return { updated, fetched: formatDate(d.fetchedAt.slice(0, 10), lang.value) }
})

function csv() {
  const labels = Object.fromEntries(countries.value.map((c) => [c, COUNTRY_NAMES[c].en]))
  const chart = new URL(`/indicator/${props.ind.id}`, location.origin)
  if (range.value !== 'all') chart.searchParams.set('range', range.value)
  const comparisons = countries.value.filter((c) => c !== 'BGD')
  if (comparisons.length) chart.searchParams.set('compare', comparisons.join(','))
  if (props.data.revisedAt) chart.searchParams.set('revision', props.data.revisedAt)
  const text = seriesToCsv(win.value, labels, [
    `${props.ind.name.en} (World Bank code ${props.ind.code})`,
    `Source: World Bank, World Development Indicators (CC BY 4.0), https://data.worldbank.org/indicator/${props.ind.code}`,
    `World Bank last updated: ${props.data.wbLastUpdated ?? 'unknown'}`,
    `Data revision: ${revisionDate(props.data)}`,
    `Via Bangladesh in Data, ${chart.href}`,
  ])
  downloadText(text, `bangladesh-${props.ind.id}${range.value === 'all' ? '' : '-' + range.value}.csv`)
}

const pngBusy = ref(false)
async function png() {
  pngBusy.value = true
  try {
    const years = Object.values(win.value).flatMap((s) => s.map(([y]) => y))
    const span = years.length ? `${yr(Math.min(...years))}–${yr(Math.max(...years))}` : ''
    const opt = indicatorOption({
      ind: props.ind,
      data: props.data,
      countries: peers.value,
      range: range.value,
      lang: lang.value,
      pal: pal.value,
      narrow: false,
      animation: false,
      markers: showEvents.value ? events.value.map((e) => ({ x: eventYear(e), label: tl(e.name) })) : undefined,
      frame: {
        title: lang.value === 'bn' ? `বাংলাদেশ: ${tl(props.ind.short)}` : `Bangladesh: ${props.ind.short.en}`,
        subtitle: `${tl(props.ind.unitNote)}  ${span}`,
        footer: `${t('source')}: World Bank, WDI (${props.ind.code}), CC BY 4.0 · ${t('dataRevision')}: ${revisionDate(props.data)}`,
      },
    })
    await downloadChartPng(opt, `bangladesh-${props.ind.id}.png`)
  } finally {
    pngBusy.value = false
  }
}

defineExpose({ range, peers })
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- controls -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="seg" role="group" :aria-label="t('range')">
        <button v-for="r in RANGES" :key="r" type="button" :aria-pressed="range === r" @click="range = r">{{ rangeLabel(r) }}</button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div class="seg" role="group" aria-label="View">
          <button type="button" :aria-pressed="view === 'chart'" @click="view = 'chart'">{{ t('chart') }}</button>
          <button type="button" :aria-pressed="view === 'table'" @click="view = 'table'">{{ t('table') }}</button>
        </div>
        <button v-if="events.length" type="button" class="chip chip-toggle" :aria-pressed="showEvents" @click="showEvents = !showEvents">{{ t('events') }}</button>
        <button type="button" class="btn btn-ghost btn-sm" @click="csv">
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" /></svg>
          {{ t('downloadCsv') }}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pngBusy" @click="png">
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m3 16 5-5 4 4 3-3 6 6" /></svg>
          {{ t('image') }}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" @click="embedOpen = true">
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 8-5 4 5 4M16 8l5 4-5 4" /></svg>
          {{ t('embed') }}
        </button>
      </div>
    </div>

    <!-- peers (also the legend) -->
    <div v-if="ind.peers && available.length" class="flex flex-wrap items-center gap-2">
      <span class="eyebrow mr-1">{{ t('compareWith') }}</span>
      <span class="chip !text-fg" aria-hidden="true"><span class="size-2.5 rounded-full" :style="{ background: pal.country.BGD }" />{{ COUNTRY_NAMES.BGD[lang] }}</span>
      <button
        v-for="c in available"
        :key="c"
        type="button"
        class="chip chip-toggle"
        :aria-pressed="peers.includes(c)"
        @click="toggle(c)"
      >
        <span class="swatch" :style="{ background: pal.country[c] }" />{{ COUNTRY_NAMES[c][lang] }}
      </button>
    </div>

    <EChart v-show="view === 'chart'" :option="option" :height="height" :label="`${tl(ind.name)}, ${t('chart')}`" />

    <section v-if="showEvents && events.length" class="rounded-2xl border border-line p-4 text-sm" :aria-label="t('events')">
      <ol class="flex flex-col gap-3">
        <li v-for="(e, i) in events" :key="e.date" class="flex gap-3">
          <span class="font-mono text-xs leading-5 text-muted">{{ digits(i + 1) }}</span>
          <div class="prose-data min-w-0">
            <p><b class="font-semibold">{{ tl(e.name) }}</b> <span class="text-muted">· {{ tl(e.when) }}</span></p>
            <p class="text-muted">{{ tl(e.detail) }} <a :href="e.source.url" target="_blank" rel="noopener">{{ t('source') }}: {{ e.source.publisher }}</a></p>
          </div>
        </li>
      </ol>
      <p class="mt-3 border-t border-line pt-3 text-xs text-muted">{{ t('eventsNote') }}</p>
    </section>

    <div v-if="view === 'table'" class="scroll-thin max-h-[440px] overflow-auto rounded-2xl border border-line">
      <table class="w-full text-sm tabular">
        <thead class="sticky top-0 bg-surface-2 text-left">
          <tr>
            <th class="eyebrow px-4 py-3">{{ t('year') }}</th>
            <th v-for="c in countries" :key="c" class="eyebrow px-4 py-3 text-right">{{ COUNTRY_NAMES[c][lang] }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="r in tableRows" :key="r.year">
            <td class="px-4 py-2 font-mono text-muted">{{ yr(r.year) }}</td>
            <td v-for="c in countries" :key="c" class="px-4 py-2 text-right font-mono whitespace-nowrap" :class="c === 'BGD' ? 'text-fg' : 'text-muted'">
              {{ formatValue(r.values[c], ind.unit, lang, { decimals: ind.decimals }) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- notes -->
    <div class="grid gap-2 border-t border-line pt-4 text-xs text-muted sm:grid-cols-[auto_1fr] sm:gap-x-6">
      <span class="eyebrow">{{ t('units') }}</span>
      <span>{{ tl(ind.unitNote) }}</span>
      <span class="eyebrow">{{ t('source') }}</span>
      <span class="prose-data">
        <a :href="`https://data.worldbank.org/indicator/${ind.code}?locations=BD`" target="_blank" rel="noopener">World Bank, World Development Indicators</a>
        ({{ ind.code }}). CC BY 4.0.
      </span>
      <span class="eyebrow">{{ t('lastUpdated') }}</span>
      <span>{{ sourceLine.updated }} · {{ t('fetched') }} {{ sourceLine.fetched }}</span>
      <template v-if="data.revisedAt">
        <span class="eyebrow">{{ t('dataRevision') }}</span>
        <time :datetime="data.revisedAt" class="tabular" dir="ltr">{{ data.revisedAt }}</time>
      </template>
    </div>

    <EmbedDialog :open="embedOpen" :id="ind.id" :range="range" :compare="countries.filter((c) => c !== 'BGD')" :revision="route.query.revision ? data.revisedAt : undefined" :title="`Bangladesh: ${ind.short.en}`" @close="embedOpen = false" />
  </div>
</template>
