<script setup lang="ts">
import { computed } from 'vue'
import { formatChange, formatValue } from '../../shared/format'
import type { Indicator } from '../../shared/indicators'
import type { SummaryItem } from '../lib/api'
import { lang, t, tl, vsYear, yr } from '../lib/i18n'
import Sparkline from './Sparkline.vue'

const props = defineProps<{ ind: Indicator; item?: SummaryItem }>()

const change = computed(() => (props.item?.change ? formatChange(props.item.change, props.ind.unit, lang.value) : null))
/** Direction only, in neutral ink: whether a rise is good or bad is the reader's call (inflation vs income). */
const dir = computed(() => {
  const a = props.item?.change?.abs
  return a == null || Math.abs(a) < 1e-9 ? 'flat' : a > 0 ? 'up' : 'down'
})
</script>

<template>
  <RouterLink
    :to="`/indicator/${ind.id}`"
    class="card group flex flex-col gap-3 p-5 transition-colors hover:border-line-strong"
  >
    <div class="flex items-start justify-between gap-3">
      <p class="eyebrow">{{ tl(ind.short) }}</p>
      <span v-if="item?.change" class="font-mono text-[0.6875rem] text-faint">{{ yr(item.change.year) }}</span>
    </div>
    <template v-if="item?.change">
      <p class="font-display text-[1.75rem] leading-none font-semibold tracking-tight tabular">
        {{ formatValue(item.change.value, ind.unit, lang, { decimals: ind.decimals }) }}
      </p>
      <p class="flex items-center gap-1.5 text-xs text-muted">
        <span v-if="change" class="font-mono font-medium text-fg">
          <span aria-hidden="true">{{ dir === 'up' ? '▲' : dir === 'down' ? '▼' : '■' }}</span> {{ change }}
        </span>
        <span v-if="item.change.prevYear">{{ vsYear(item.change.prevYear) }}</span>
      </p>
      <Sparkline :points="item.spark" class="mt-auto" />
    </template>
    <p v-else class="text-sm text-muted">{{ t('noData') }}</p>
  </RouterLink>
</template>
