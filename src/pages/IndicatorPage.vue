<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { COUNTRY_NAMES, PEERS } from '../../shared/countries'
import { formatChange, formatNumber, formatValue } from '../../shared/format'
import { INDICATOR_BY_ID, INDICATORS, topicOf } from '../../shared/indicators'
import { TRACKED_INDICATOR } from '../../shared/revisions'
import { latestChange, rankIn, type IndicatorData } from '../../shared/transform'
import IndicatorChart from '../components/IndicatorChart.vue'
import RevisionHistory from '../components/RevisionHistory.vue'
import { getIndicator, NotReady } from '../lib/api'
import { lang, t, tl, vsYear, yr } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
import NotFound from './NotFound.vue'

const route = useRoute()
const id = computed(() => String(route.params.id))
const ind = computed(() => INDICATOR_BY_ID[id.value])
const revision = computed(() => id.value === TRACKED_INDICATOR && typeof route.query.revision === 'string' ? route.query.revision : undefined)
const data = shallowRef<IndicatorData | null>(null)
const state = ref<'loading' | 'ok' | 'empty' | 'error'>('loading')

usePageTitle(() => (ind.value ? tl(ind.value.short) : t('notFound')))

let requested = 0
async function load() {
  const request = ++requested
  data.value = null
  if (!ind.value) return
  state.value = 'loading'
  try {
    const result = await getIndicator(id.value, revision.value)
    if (requested !== request) return
    data.value = result
    state.value = 'ok'
  } catch (e) {
    if (requested !== request) return
    state.value = e instanceof NotReady ? 'empty' : 'error'
  }
}
watch([id, revision], load, { immediate: true })

const latest = computed(() => latestChange(data.value?.series.BGD))
const change = computed(() => (latest.value && ind.value ? formatChange(latest.value, ind.value.unit, lang.value) : null))

/** "Bangladesh ranks 4th of 6 countries in 2024" — only among countries (not the South Asia aggregate). */
const rank = computed(() => {
  if (!data.value || !latest.value || !ind.value?.peers) return null
  const cs = (['BGD', ...PEERS.filter((p) => p !== 'SAS')] as const).filter((c) => data.value!.series[c]?.length)
  const order = rankIn(data.value.series, latest.value.year, [...cs])
  if (order.length < 3) return null
  const pos = order.indexOf('BGD') + 1
  if (!pos) return null
  const L = lang.value
  const n = order.length
  return L === 'bn'
    ? `${yr(latest.value.year)} সালে ${formatNumber(n, L)}টি দেশের মধ্যে বাংলাদেশ ${formatNumber(pos, L)} নম্বরে (সর্বোচ্চ থেকে)।`
    : `In ${latest.value.year}, Bangladesh had the ${ordinal(pos)}highest value of the ${n} countries with data (${order.map((c) => COUNTRY_NAMES[c].en).join(', ')}).`
})
const ordinal = (n: number) => (n === 1 ? '' : n + (n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') + ' ')

const related = computed(() => (ind.value ? INDICATORS.filter((i) => i.topic === ind.value!.topic && i.id !== ind.value!.id) : []))
const latestQuery = computed(() => ({ ...route.query, revision: undefined }))
</script>

<template>
  <NotFound v-if="!ind" />
  <article v-else class="flex flex-col gap-8">
    <header class="rise flex flex-col gap-4">
      <nav class="eyebrow flex flex-wrap items-center gap-2" aria-label="Breadcrumb">
        <RouterLink to="/" class="hover:text-fg">{{ t('home') }}</RouterLink>
        <span aria-hidden="true">/</span>
        <RouterLink :to="`/topic/${ind.topic}`" class="hover:text-fg">{{ tl(topicOf(ind.topic).name) }}</RouterLink>
      </nav>
      <h1 class="font-display text-3xl leading-tight font-bold tracking-tight sm:text-5xl">{{ tl(ind.name) }}</h1>
      <p class="max-w-3xl text-base text-muted sm:text-lg">{{ tl(ind.blurb) }}</p>
    </header>

    <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section class="card p-4 sm:p-6">
        <div v-if="revision" class="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <p>{{ t('dataRevision') }} <time :datetime="revision" class="tabular">{{ revision }}</time></p>
          <RouterLink :to="{ query: latestQuery }" class="btn btn-ghost btn-sm">{{ t('latestRevision') }}</RouterLink>
        </div>
        <div v-if="state === 'loading'" class="h-[460px] animate-pulse rounded-2xl bg-surface-2/60" />
        <div v-else-if="state !== 'ok'" class="flex h-60 flex-col items-center justify-center gap-3 text-center text-sm text-muted">
          <p>{{ state === 'empty' ? t(revision ? 'revisionMissing' : 'noData') : t('loadError') }}</p>
          <button class="btn btn-ghost btn-sm" type="button" @click="load">{{ t('retry') }}</button>
        </div>
        <IndicatorChart v-else-if="data" :key="ind.id" :ind="ind" :data="data" />
      </section>

      <aside class="flex flex-col gap-4">
        <div v-if="latest" class="card card-glow flex flex-col gap-2 p-5">
          <p class="eyebrow">{{ t('latest') }} · {{ yr(latest.year) }}</p>
          <p class="font-display text-4xl leading-none font-semibold tracking-tight tabular">
            {{ formatValue(latest.value, ind.unit, lang, { decimals: ind.decimals }) }}
          </p>
          <p v-if="change" class="text-sm text-muted">
            <span class="font-mono text-fg">{{ change }}</span> {{ vsYear(latest.prevYear!) }}
            <span class="text-faint">({{ formatValue(latest.prev, ind.unit, lang, { decimals: ind.decimals }) }})</span>
          </p>
          <p v-if="rank" class="border-t border-line pt-3 text-sm text-muted">{{ rank }}</p>
        </div>
        <RouterLink v-if="ind.id === 'exchange-rate'" to="/fx" class="card flex flex-col gap-1 p-5 transition-colors hover:border-line-strong">
          <span class="eyebrow">{{ t('dailySeries') }}</span>
          <span class="text-sm text-muted">{{ lang === 'bn' ? 'ডলার, ইউরো, পাউন্ড, রুপি, রিয়াল, দিরহাম ও রিঙ্গিতের বিপরীতে প্রতিদিনের টাকার হার →' : 'Taka against the dollar, euro, pound, rupee, riyal, dirham and ringgit, every day →' }}</span>
        </RouterLink>
        <details v-if="data?.sourceNote" class="card p-5 text-sm">
          <summary class="eyebrow cursor-pointer">{{ t('definition') }} (World Bank)</summary>
          <p class="mt-3 leading-relaxed whitespace-pre-line text-muted" lang="en">{{ data.sourceNote }}</p>
          <p v-if="data.sourceOrg" class="mt-3 border-t border-line pt-3 text-xs break-words text-faint" lang="en">{{ data.sourceOrg }}</p>
        </details>
        <div v-if="related.length" class="card flex flex-col gap-1 p-5">
          <p class="eyebrow mb-2">{{ tl(topicOf(ind.topic).name) }}</p>
          <RouterLink v-for="r in related" :key="r.id" :to="`/indicator/${r.id}`" class="rounded-xl px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg">
            {{ tl(r.short) }}
          </RouterLink>
        </div>
      </aside>
    </div>
    <RevisionHistory v-if="ind.id === TRACKED_INDICATOR" :revision="revision" />
  </article>
</template>
