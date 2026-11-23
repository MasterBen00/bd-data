<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { ECharts } from '../charts/echarts'

const props = withDefaults(defineProps<{ option: Record<string, unknown> | null; height?: string; label?: string }>(), {
  height: '380px',
  label: 'Chart',
})

const el = ref<HTMLDivElement>()
const chart = shallowRef<ECharts | null>(null)
let ro: ResizeObserver | null = null
let disposed = false
// One shared init: an option change while ECharts is still loading must not init twice.
let initing: Promise<void> | null = null

async function init() {
  const echarts = (await import('../charts/echarts')).default
  if (!el.value || disposed) return
  chart.value = echarts.init(el.value, undefined, { renderer: 'canvas' })
  ro = new ResizeObserver(() => chart.value?.resize())
  ro.observe(el.value)
}

async function render() {
  if (!el.value || !props.option) return
  if (!chart.value) await (initing ??= init())
  if (!props.option || disposed) return
  chart.value?.setOption(props.option, { notMerge: true })
}

onMounted(render)
watch(() => props.option, render)
onBeforeUnmount(() => {
  disposed = true
  ro?.disconnect()
  chart.value?.dispose()
})

defineExpose({ chart })
</script>

<template>
  <!-- ECharts owns the inner div; Vue only manages the wrapper and the placeholder. -->
  <div class="relative" :style="{ height, width: '100%' }">
    <div ref="el" role="img" :aria-label="label" class="absolute inset-0" />
    <div v-if="!chart" class="pointer-events-none absolute inset-0 grid place-items-center">
      <div class="h-1/2 w-full animate-pulse rounded-2xl bg-surface-2/60" />
    </div>
  </div>
</template>
