<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatDate, formatNumber } from '../../shared/format'
import { INDICATORS, TOPICS } from '../../shared/indicators'
import fuelData from '../../data/fuel-prices.json'
import type { FuelDataset } from '../../shared/fuel'
import { lang, t, tl } from '../lib/i18n'
import { usePageTitle } from '../lib/title'

usePageTitle(() => t('dataSources'))

interface Status {
  indicators: { indicator: string; wb_last_updated: string | null; fetched_at: string }[]
  expected: number
  fx: { first: string | null; last: string | null; days: number } | null
}
const status = ref<Status | null>(null)
onMounted(async () => {
  status.value = await fetch('/api/status')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
})
const byId = computed(() => Object.fromEntries((status.value?.indicators ?? []).map((r) => [r.indicator, r])))
const fuel = fuelData as FuelDataset
const publishers = [...new Set(fuel.entries.map((e) => e.publisher))].sort()
const bn = computed(() => lang.value === 'bn')
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="rise flex flex-col gap-3">
      <p class="eyebrow">{{ t('sources') }}</p>
      <h1 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">{{ t('dataSources') }}</h1>
      <p class="max-w-3xl text-base text-muted">
        {{
          bn
            ? 'এই সাইটের প্রতিটি সংখ্যা নিচের কোনো একটি সূত্র থেকে নেওয়া। যা যাচাই করা যায়নি তা আমরা বাদ দিয়েছি। চার্ট পুনঃব্যবহার করলে মূল সূত্রের নাম উল্লেখ করুন।'
            : 'Every number on this site comes from one of the sources below. Anything we could not verify is left out. If you reuse a chart, credit the original source.'
        }}
      </p>
    </header>

    <section class="card prose-data flex flex-col gap-4 p-5 sm:p-7">
      <h2 class="font-display text-2xl font-semibold">World Bank · World Development Indicators</h2>
      <p class="text-sm text-muted">
        {{ bn ? 'সব বার্ষিক সূচক (বিনিময় হারের দীর্ঘমেয়াদি সিরিজসহ)' : 'All annual indicators, including the long-run official exchange rate,' }}
        {{ bn ? 'আসে' : 'come from the' }}
        <a href="https://datahelpdesk.worldbank.org/knowledgebase/articles/889392" target="_blank" rel="noopener">World Bank Indicators API</a>
        {{ bn ? '(চাবি ছাড়া বিনামূল্যে)। লাইসেন্স:' : '(free, no key). Licence:' }}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>
        (<a href="https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets" target="_blank" rel="noopener">{{ bn ? 'ব্যবহারের শর্ত' : 'terms of use' }}</a>).
        {{ bn ? 'প্রতিটি সূচকের মূল প্রতিষ্ঠান (যেমন আইএমএফ, আইএলও, আইটিইউ) সূচকের পাতায় দেখানো হয়েছে।' : 'The original compiler of each series (for example the IMF, ILO or ITU) is named on its page.' }}
      </p>
      <p class="text-sm text-muted">
        {{
          bn
            ? 'হালনাগাদ: প্রতি ঘণ্টায় একটি নির্ধারিত কাজ চলে; প্রতিটি সূচক সপ্তাহে একবার নতুন করে আনা হয় এবং আমাদের ডেটাবেসে (Cloudflare D1) রাখা হয়। দর্শকরা কখনো সরাসরি বিশ্বব্যাংকের সার্ভারে যান না।'
            : 'Update schedule: an hourly job refreshes each indicator once a week and stores it in our database (Cloudflare D1). Visitors never hit the World Bank directly. Aggregates and peers: India, Pakistan, Sri Lanka, Vietnam, Nepal and the World Bank’s South Asia region.'
        }}
      </p>
      <div class="scroll-thin overflow-x-auto">
        <table class="w-full min-w-[620px] text-sm">
          <thead class="text-left">
            <tr>
              <th class="eyebrow py-2 pr-4">{{ t('indicator') }}</th>
              <th class="eyebrow py-2 pr-4">Code</th>
              <th class="eyebrow py-2 pr-4">{{ t('lastUpdated') }}</th>
              <th class="eyebrow py-2">{{ t('fetched') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line border-t border-line">
            <template v-for="tp in TOPICS" :key="tp.id">
              <tr>
                <td colspan="4" class="eyebrow pt-4 pb-1 !text-fg">{{ tl(tp.name) }}</td>
              </tr>
              <tr v-for="i in INDICATORS.filter((x) => x.topic === tp.id)" :key="i.id">
                <td class="py-2 pr-4"><RouterLink :to="`/indicator/${i.id}`">{{ tl(i.short) }}</RouterLink></td>
                <td class="py-2 pr-4 font-mono text-xs">
                  <a :href="`https://data.worldbank.org/indicator/${i.code}?locations=BD`" target="_blank" rel="noopener">{{ i.code }}</a>
                </td>
                <td class="py-2 pr-4 font-mono text-xs text-muted">{{ byId[i.id]?.wb_last_updated ? formatDate(byId[i.id].wb_last_updated!, lang) : '–' }}</td>
                <td class="py-2 font-mono text-xs text-muted">{{ byId[i.id] ? formatDate(byId[i.id].fetched_at.slice(0, 10), lang) : '–' }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <section class="card prose-data flex flex-col gap-3 p-5 sm:p-7">
      <h2 class="font-display text-2xl font-semibold">{{ t('exchangeRates') }} · ExchangeRate-API</h2>
      <p class="text-sm text-muted">
        {{ bn ? 'দৈনিক টাকার হার আসে' : 'Daily taka rates come from the' }}
        <a href="https://www.exchangerate-api.com/docs/free" target="_blank" rel="noopener">ExchangeRate-API open access endpoint</a>
        (open.er-api.com), {{ bn ? 'যা চাবি ছাড়া বিনামূল্যে এবং কৃতিত্ব উল্লেখ সাপেক্ষে ব্যবহারযোগ্য' : 'which is free without a key, with attribution required' }}
        (<a href="https://www.exchangerate-api.com/terms" target="_blank" rel="noopener">{{ bn ? 'শর্ত' : 'terms' }}</a>).
        <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a>.
        {{
          bn
            ? 'প্রতিদিন একবার সংগ্রহ করে আমাদের ডেটাবেসে রাখা হয়, তাই এই সিরিজ আমাদের নিজেদের তৈরি। এগুলো বাজারের মধ্যহার; আনুষ্ঠানিক হারের জন্য বাংলাদেশ ব্যাংক দেখুন। ইউরোপীয় কেন্দ্রীয় ব্যাংকের (ফ্রাঙ্কফুর্টার) হারে টাকা নেই।'
            : 'We fetch once a day and keep the history ourselves, so the daily series is our own and starts on the day the site went live. These are market mid-rates; for official rates see Bangladesh Bank. (The ECB reference rates, e.g. via Frankfurter, do not include the taka.)'
        }}
      </p>
      <p v-if="status?.fx?.days" class="text-xs text-muted">
        {{ bn ? `সংগৃহীত: ${formatNumber(status.fx.days, lang)} দিন, ${formatDate(status.fx.first!, lang)} থেকে ${formatDate(status.fx.last!, lang)}` : `Collected so far: ${status.fx.days} day(s), ${formatDate(status.fx.first!, lang)} to ${formatDate(status.fx.last!, lang)}.` }}
      </p>
    </section>

    <section class="card prose-data flex flex-col gap-3 p-5 sm:p-7">
      <h2 class="font-display text-2xl font-semibold">{{ t('fuelPrices') }}</h2>
      <p class="text-sm text-muted">
        {{
          bn
            ? 'জ্বালানির দামের কোনো এপিআই নেই। আমরা জ্বালানি ও খনিজ সম্পদ বিভাগ এবং বিইআরসির ঘোষণা যেসব সংবাদ প্রতিবেদনে প্রকাশিত হয়েছে সেগুলো থেকে একটি ছোট তালিকা তৈরি করেছি। প্রতিটি তথ্যের সঙ্গে সূত্রের লিংক এবং যেখানে সম্ভব দ্বিতীয় একটি সূত্র আছে।'
            : 'There is no API for fuel prices. We keep a small, hand-checked list built from news reports of announcements by the Energy and Mineral Resources Division and BERC. Each entry links to the page that states the price, and to a second source where we found one.'
        }}
        {{ bn ? 'প্রকাশক:' : 'Publishers:' }} {{ publishers.join(', ') }}.
        <RouterLink to="/fuel">{{ bn ? 'সব তথ্য দেখুন' : 'See every entry' }}</RouterLink>.
      </p>
    </section>

    <section class="card prose-data flex flex-col gap-3 p-5 sm:p-7 text-sm text-muted">
      <h2 class="font-display text-2xl font-semibold text-fg">{{ bn ? 'পদ্ধতি ও অন্যান্য' : 'Method and credits' }}</h2>
      <ul class="list-disc space-y-1.5 pl-5">
        <li>{{ bn ? 'পরিবর্তন: শতাংশভিত্তিক সূচকে শতাংশ পয়েন্টে, বাকিগুলোতে শতাংশে, আগের পাওয়া মানের সঙ্গে তুলনা করে।' : 'Change is shown in percentage points for rates and shares, and in percent for everything else, against the previous available year.' }}</li>
        <li>{{ bn ? 'সূচক (=১০০): প্রতিটি সিরিজকে প্রথম সাধারণ বছরের মান দিয়ে ভাগ করে ১০০ দিয়ে গুণ করা হয়।' : 'Indexed charts divide each series by its value in the first year all series share, times 100.' }}</li>
        <li>{{ bn ? 'বাংলা মোডে সংখ্যা বাংলা অঙ্কে এবং লাখ-কোটি পদ্ধতিতে দেখানো হয়।' : 'In Bangla mode numbers use Bangla digits and lakh/crore grouping.' }}</li>
        <li>
          {{ bn ? 'কোড ও চার্ট:' : 'Code and charts:' }} <a href="https://echarts.apache.org" target="_blank" rel="noopener">Apache ECharts</a> (Apache 2.0),
          <a href="https://vuejs.org" target="_blank" rel="noopener">Vue</a> (MIT), <a href="https://hono.dev" target="_blank" rel="noopener">Hono</a> (MIT).
          {{ bn ? 'ফন্ট:' : 'Fonts:' }} Bricolage Grotesque, Inter, JetBrains Mono, Hind Siliguri (SIL OFL 1.1).
        </li>
      </ul>
    </section>
  </div>
</template>
