<script setup lang="ts">
import { computed } from 'vue'

/** Tiny dependency-free SVG sparkline (no chart library on first paint). */
const props = withDefaults(defineProps<{ points: [number | string, number][]; color?: string; height?: number; step?: boolean }>(), {
  color: 'var(--c-bd)',
  height: 40,
  step: false,
})
const W = 160
const path = computed(() => {
  const pts = props.points
  if (pts.length < 2) return { line: '', area: '', last: null as null | [number, number] }
  const xs = pts.map(([x]) => (typeof x === 'number' ? x : Date.parse(x)))
  const ys = pts.map(([, y]) => y)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const H = props.height
  const sx = (x: number) => ((x - x0) / (x1 - x0 || 1)) * (W - 6) + 3
  const sy = (y: number) => H - 4 - ((y - y0) / (y1 - y0 || 1)) * (H - 8)
  let d = ''
  pts.forEach((_, i) => {
    const X = sx(xs[i])
    const Y = sy(ys[i])
    if (i === 0) d += `M${X.toFixed(1)} ${Y.toFixed(1)}`
    else if (props.step) d += `H${X.toFixed(1)}V${Y.toFixed(1)}`
    else d += `L${X.toFixed(1)} ${Y.toFixed(1)}`
  })
  const lastX = sx(xs[xs.length - 1])
  const area = `${d}L${lastX.toFixed(1)} ${H}L${sx(xs[0]).toFixed(1)} ${H}Z`
  return { line: d, area, last: [lastX, sy(ys[ys.length - 1])] as [number, number] }
})
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${height}`" preserveAspectRatio="none" class="w-full overflow-visible" :style="{ height: height + 'px' }" aria-hidden="true">
    <path v-if="path.area" :d="path.area" :fill="color" fill-opacity="0.12" />
    <path v-if="path.line" :d="path.line" fill="none" :stroke="color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
  </svg>
</template>
