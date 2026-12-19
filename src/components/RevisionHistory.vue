<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { COUNTRY_NAMES } from '../../shared/countries'
import type { RevisionChanges } from '../../shared/revisions'
import { getGdpRevision, getGdpRevisions } from '../lib/api'
import { downloadText } from '../lib/download'
import { lang, t, yr } from '../lib/i18n'

const props = defineProps<{ revision?: string }>()
const route = useRoute()
const dates = ref<string[]>([])
const selected = ref('')
const details = ref<RevisionChanges | null>(null)
const loading = ref(true)
const failed = ref(false)

async function load() {
  loading.value = true
  failed.value = false
  try {
    dates.value = await getGdpRevisions()
    selected.value = (props.revision && dates.value.includes(props.revision) ? props.revision : dates.value[0]) ?? ''
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

async function loadDetails(date: string) {
  details.value = null
  failed.value = false
  if (!date) return
  try {
    const result = await getGdpRevision(date)
    if (selected.value === date) details.value = result
  } catch {
    if (selected.value === date) failed.value = true
  }
}

onMounted(load)
watch(selected, loadDetails)
watch(() => props.revision, (date) => {
  if (date && dates.value.includes(date)) selected.value = date
})

function downloadChanges() {
  const revision = details.value
  if (!revision?.previousRevision) return
  const rows = [
    ['country_code', 'observation_year', 'previous_gdp_usd', 'revised_gdp_usd', 'previous_revision', 'revision'],
    ...revision.changes.map(change => [
      change.country, change.year, change.before ?? '', change.after ?? '', revision.previousRevision, revision.revisedAt,
    ]),
  ]
  downloadText(rows.map(row => row.join(',')).join('\r\n'), `gdp-revision-${revision.revisedAt.slice(0, 10)}.csv`)
}

function valueText(value: number | null) {
  return value == null ? t('noObservation') : value.toLocaleString(lang.value === 'bn' ? 'bn-BD' : 'en-US', { maximumSignificantDigits: 21 })
}
</script>

<template>
  <section class="card flex flex-col gap-4 p-4 sm:p-6" aria-labelledby="gdp-revisions">
    <h2 id="gdp-revisions" class="font-display text-2xl font-bold">{{ t('revisionHistory') }}</h2>
    <p class="text-sm text-muted">{{ t('revisionHelp') }}</p>
    <div v-if="dates.length" class="flex flex-wrap items-end gap-3">
      <label class="flex flex-col gap-1 text-sm text-muted">
        {{ t('dataRevision') }}
        <select v-model="selected" class="rounded-xl border border-line bg-surface-2 px-3 py-2 text-fg tabular" dir="ltr">
          <option v-for="date in dates" :key="date" :value="date">{{ date }}</option>
        </select>
      </label>
      <button v-if="details?.previousRevision && details.changes.length" type="button" class="btn btn-ghost btn-sm" @click="downloadChanges">{{ t('downloadRevisionCsv') }}</button>
      <RouterLink v-if="selected && selected !== revision" :to="{ query: { ...route.query, revision: selected } }" class="btn btn-ghost btn-sm">{{ t('openRevision') }}</RouterLink>
    </div>
    <p v-if="loading || (selected && !details && !failed)" class="text-sm text-muted" role="status">{{ t('loading') }}</p>
    <div v-else-if="failed" class="flex flex-wrap items-center gap-2">
      <p class="text-sm text-muted" role="alert">{{ t('loadError') }}</p>
      <button class="btn btn-ghost btn-sm" type="button" @click="selected ? loadDetails(selected) : load()">{{ t('retry') }}</button>
    </div>
    <p v-else-if="!dates.length" class="text-sm text-muted">{{ t('noData') }}</p>
    <p v-else-if="details && !details.previousRevision" class="text-sm text-muted">{{ t('revisionBaseline') }}</p>
    <div v-else-if="details" class="scroll-thin max-h-[440px] overflow-auto rounded-2xl border border-line">
      <table class="w-full text-sm tabular">
        <thead class="sticky top-0 bg-surface-2 text-left">
          <tr>
            <th scope="col" class="eyebrow px-4 py-3">{{ t('country') }}</th>
            <th scope="col" class="eyebrow px-4 py-3">{{ t('year') }}</th>
            <th scope="col" class="eyebrow px-4 py-3 text-right">{{ t('priorValue') }}</th>
            <th scope="col" class="eyebrow px-4 py-3 text-right">{{ t('revisedValue') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr v-for="change in details.changes" :key="`${change.country}-${change.year}`">
            <td class="px-4 py-2">{{ COUNTRY_NAMES[change.country][lang] }}</td>
            <td class="px-4 py-2 text-muted">{{ yr(change.year) }}</td>
            <td class="px-4 py-2 text-right whitespace-nowrap">{{ valueText(change.before) }}</td>
            <td class="px-4 py-2 text-right whitespace-nowrap">{{ valueText(change.after) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
