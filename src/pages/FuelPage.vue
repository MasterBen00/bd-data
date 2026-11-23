<script setup lang="ts">
import { computed } from 'vue'
import { formatDate, formatNumber, formatValue } from '../../shared/format'
import { FUEL_NAMES, fuelSeries, latestFuel, type FuelDataset, type FuelProduct } from '../../shared/fuel'
import fuelData from '../../data/fuel-prices.json'
import { isoDateLabel } from '../charts/indicatorChart'
import { buildOption, type ChartSeries } from '../charts/options'
import EChart from '../components/EChart.vue'
import { downloadText } from '../lib/download'
import { toCsv } from '../../shared/transform'
import { lang, t, tl } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
import { useNarrow, usePalette } from '../lib/useChart'

usePageTitle(() => t('fuelPrices'))

const data = fuelData as FuelDataset
const pal = usePalette()
const narrow = useNarrow()
const series = fuelSeries(data.entries)
const latest = latestFuel(data.entries)

const colorOf = (p: FuelProduct) =>
  ({ octane: pal.value.country.NPL, petrol: pal.value.country.IND, diesel: pal.value.country.PAK, kerosene: pal.value.country.LKA, lpg: pal.value.country.BGD })[p]

const tk = (v: number) => formatValue(v, 'bdt_per_usd', lang.value, { decimals: v % 1 ? 2 : 0 })

function chart(products: FuelProduct[]) {
  const cs: ChartSeries[] = products.map((p, i) => ({
    key: p,
    label: tl(FUEL_NAMES[p]),
    color: colorOf(p),
    data: series[p].map((x) => [x.date, x.price]),
    primary: i === 0,
    sparse: p === 'lpg',
  }))
  return buildOption({
    kind: 'line',
    series: cs,
    x: 'time',
    step: true,
    lang: lang.value,
    pal: pal.value,
    format: (v) => tk(v),
    axisFormat: (v) => formatNumber(v, lang.value, 0),
    xFormat: (v) => isoDateLabel(v, lang.value).replace(/^\S+\s/, ''),
    tooltipTitle: (x) => isoDateLabel(x, lang.value),
    endLabels: !narrow.value && products.length > 1,
  })
}
const liquids: FuelProduct[] = ['octane', 'petrol', 'diesel', 'kerosene']
const liquidOption = computed(() => chart(liquids))
const lpgOption = computed(() => chart(['lpg']))

const rows = computed(() => [...data.entries].reverse())

function csv() {
  downloadText(
    toCsv(
      ['date', 'product', 'price_bdt', 'unit', 'publisher', 'source_url', 'cross_check_url', 'note'],
      data.entries.map((e) => [e.date, e.product, e.price, e.unit, e.publisher, e.source_url, e.cross_check_url ?? '', e.note ?? '']),
      ['Bangladesh retail fuel price changes, compiled by Bangladesh in Data from the cited reports', `Last reviewed ${data.last_reviewed}`],
    ),
    'bangladesh-fuel-prices.csv',
  )
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="rise flex flex-col gap-3">
      <nav class="eyebrow flex gap-2" aria-label="Breadcrumb">
        <RouterLink to="/topic/money" class="hover:text-fg">{{ lang === 'bn' ? 'টাকা ও দাম' : 'Money & Prices' }}</RouterLink>
      </nav>
      <h1 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">{{ t('fuelPrices') }}</h1>
      <p class="max-w-3xl text-base text-muted">
        {{
          lang === 'bn'
            ? 'সরকার নির্ধারিত খুচরা জ্বালানির দাম। শুধু সেই পরিবর্তনগুলো রাখা হয়েছে যা প্রকাশিত সূত্রে যাচাই করা গেছে; প্রতিটি তথ্যের সঙ্গে সূত্রের লিংক আছে। কোনো মাসের তথ্য না থাকলে আমরা অনুমান করিনি।'
            : 'Government-set retail fuel prices. We list only the changes we could verify in a published report, each with a link to its source. Where a month is missing we have not guessed.'
        }}
      </p>
    </header>

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <div v-for="f in latest" :key="f.product" class="card flex flex-col gap-1 p-4">
        <span class="eyebrow">{{ tl(FUEL_NAMES[f.product]) }}</span>
        <template v-if="f.latest">
          <span class="font-display text-2xl font-semibold tabular">{{ tk(f.latest.price) }}</span>
          <span class="text-xs text-muted">{{ f.product === 'lpg' ? t('perKg') : t('perLitre') }}</span>
          <span class="text-xs text-faint">
            {{ lang === 'bn' ? `${formatDate(f.latest.date, lang)} থেকে` : `since ${formatDate(f.latest.date, lang)}` }}
            <template v-if="f.prev"> · {{ t('previous') }} {{ tk(f.prev.price) }}</template>
          </span>
        </template>
      </div>
    </div>

    <section class="card flex flex-col gap-4 p-4 sm:p-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="font-display text-xl font-semibold">{{ lang === 'bn' ? 'অকটেন, পেট্রল, ডিজেল ও কেরোসিন' : 'Octane, petrol, diesel and kerosene' }}</h2>
          <p class="text-sm text-muted">{{
              lang === 'bn'
                ? 'টাকা প্রতি লিটার। প্রতিটি ধাপ একটি যাচাই করা পরিবর্তন; পরের যাচাই করা পরিবর্তন পর্যন্ত দাম অপরিবর্তিত ধরা হয়েছে (২০২৪–২৫ সালের কয়েকটি মাসিক সিদ্ধান্ত এখনো যাচাই বাকি)।'
                : 'Taka per litre. Each step is a verified change; the line assumes a price held until the next verified change (a few monthly decisions in 2024–25 are not yet verified).'
            }}</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="csv">{{ t('downloadCsv') }}</button>
      </div>
      <div v-if="narrow" class="flex flex-wrap gap-2">
        <span v-for="p in liquids" :key="p" class="chip"><span class="size-2.5 rounded-full" :style="{ background: colorOf(p) }" />{{ tl(FUEL_NAMES[p]) }}</span>
      </div>
      <EChart :option="liquidOption" height="380px" :label="t('fuelPrices')" />
    </section>

    <section class="card flex flex-col gap-4 p-4 sm:p-6">
      <div>
        <h2 class="font-display text-xl font-semibold">{{ lang === 'bn' ? 'এলপিজি' : 'LPG' }}</h2>
        <p class="text-sm text-muted">
          {{
            lang === 'bn'
              ? 'টাকা প্রতি কেজি, ভ্যাটসহ, বাংলাদেশ এনার্জি রেগুলেটরি কমিশন (বিইআরসি) নির্ধারিত। বিইআরসি প্রতি মাসে দাম ঠিক করে; এখানে কেবল যাচাই করা মাসগুলো বিন্দু হিসেবে দেখানো হয়েছে; ড্যাশ রেখা শুধু বিন্দুগুলো জোড়ে, মাঝের দাম দেখায় না।'
              : 'Taka per kg including VAT, set monthly by the Bangladesh Energy Regulatory Commission (BERC). Only the months we could verify are shown as dots; the dashed line just joins them and does not show prices in between.'
          }}
        </p>
      </div>
      <EChart :option="lpgOption" height="260px" label="LPG" />
    </section>

    <section class="card flex flex-col gap-4 p-4 sm:p-6">
      <h2 class="font-display text-xl font-semibold">{{ t('allChanges') }}</h2>
      <div class="scroll-thin overflow-x-auto">
        <table class="w-full min-w-[640px] text-sm">
          <thead class="text-left">
            <tr>
              <th class="eyebrow py-2 pr-4">{{ t('date') }}</th>
              <th class="eyebrow py-2 pr-4">{{ t('product') }}</th>
              <th class="eyebrow py-2 pr-4 text-right">{{ t('price') }}</th>
              <th class="eyebrow py-2">{{ t('source') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line border-t border-line">
            <tr v-for="e in rows" :key="e.date + e.product" class="align-top">
              <td class="py-2 pr-4 font-mono text-xs whitespace-nowrap text-muted">{{ formatDate(e.date, lang) }}</td>
              <td class="py-2 pr-4">{{ tl(FUEL_NAMES[e.product]) }}</td>
              <td class="py-2 pr-4 text-right font-mono whitespace-nowrap">{{ tk(e.price) }}<span class="text-faint">/{{ e.unit === 'kg' ? 'kg' : 'L' }}</span></td>
              <td class="prose-data py-2 text-xs text-muted">
                <a :href="e.source_url" target="_blank" rel="noopener">{{ e.publisher }}</a>
                <template v-if="e.cross_check_url"> · <a :href="e.cross_check_url" target="_blank" rel="noopener">{{ t('crossCheck') }}</a></template>
                <span v-if="e.note" class="mt-1 block text-faint" lang="en">{{ e.note }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-xs text-muted">
        {{
          lang === 'bn'
            ? `সর্বশেষ পর্যালোচনা ${formatDate(data.last_reviewed, lang)}। সূত্র: সংবাদমাধ্যমে প্রকাশিত জ্বালানি ও খনিজ সম্পদ বিভাগ এবং বিইআরসির ঘোষণা।`
            : `Last reviewed ${formatDate(data.last_reviewed, lang)}. Sources: announcements by the Energy and Mineral Resources Division and BERC as reported by the outlets linked.`
        }}
      </p>
    </section>
  </div>
</template>
