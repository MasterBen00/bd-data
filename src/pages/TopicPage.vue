<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { INDICATORS, TOPICS } from '../../shared/indicators'
import StatCard from '../components/StatCard.vue'
import { getSummary, type Summary } from '../lib/api'
import { lang, t, tl } from '../lib/i18n'
import { usePageTitle } from '../lib/title'
import NotFound from './NotFound.vue'

const route = useRoute()
const topic = computed(() => TOPICS.find((x) => x.id === route.params.topic))
const list = computed(() => INDICATORS.filter((i) => i.topic === topic.value?.id))
const summary = ref<Summary | null>(null)
const byId = computed(() => Object.fromEntries((summary.value?.items ?? []).map((i) => [i.id, i])))
onMounted(async () => {
  summary.value = await getSummary().catch(() => null)
})
usePageTitle(() => (topic.value ? tl(topic.value.name) : t('notFound')))
</script>

<template>
  <NotFound v-if="!topic" />
  <div v-else class="flex flex-col gap-8">
    <header class="rise flex flex-col gap-3">
      <p class="eyebrow">{{ t('topics') }}</p>
      <h1 class="font-display text-4xl font-bold tracking-tight sm:text-5xl">{{ tl(topic.name) }}</h1>
      <p class="max-w-2xl text-base text-muted sm:text-lg">{{ tl(topic.blurb) }}</p>
    </header>
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <template v-if="topic.id === 'money'">
        <RouterLink to="/fx" class="card card-glow flex flex-col gap-2 p-5 transition-colors hover:border-line-strong">
          <p class="eyebrow">{{ t('exchangeRates') }}</p>
          <p class="font-display text-xl font-semibold">{{ lang === 'bn' ? 'আজকের টাকার হার' : 'Taka rates, daily' }}</p>
          <p class="text-sm text-muted">USD · EUR · GBP · INR · SAR · AED · MYR</p>
        </RouterLink>
        <RouterLink to="/fuel" class="card card-glow flex flex-col gap-2 p-5 transition-colors hover:border-line-strong">
          <p class="eyebrow">{{ t('fuelPrices') }}</p>
          <p class="font-display text-xl font-semibold">{{ lang === 'bn' ? 'অকটেন, পেট্রল, ডিজেল, কেরোসিন, এলপিজি' : 'Octane, petrol, diesel, kerosene, LPG' }}</p>
          <p class="text-sm text-muted">{{ lang === 'bn' ? 'প্রতিটি পরিবর্তন সূত্রসহ' : 'Every change, with a source for each' }}</p>
        </RouterLink>
      </template>
      <StatCard v-for="ind in list" :key="ind.id" :ind="ind" :item="byId[ind.id]" />
    </div>
  </div>
</template>
