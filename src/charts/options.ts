import type { Lang } from '../../shared/indicators'
import type { Palette } from './colors'

export interface ChartSeries {
  key: string
  label: string
  color: string
  data: [number | string, number][]
  /** The focus series (Bangladesh): thicker line, bold end label. */
  primary?: boolean
  dashed?: boolean
  yAxisIndex?: 0 | 1
  /** Only some observations are known: draw dots joined by a faint dashed line, never steps. */
  sparse?: boolean
}

export interface BuildOptions {
  kind: 'line' | 'area' | 'bar'
  series: ChartSeries[]
  /** 'year' = numeric years on x; 'time' = ISO dates. */
  x: 'year' | 'time'
  lang: Lang
  pal: Palette
  /** Tooltip / end-label value format, per axis. */
  format: (v: number, axis: 0 | 1) => string
  /** Axis tick format, per axis. */
  axisFormat: (v: number, axis: 0 | 1) => string
  xFormat: (v: number) => string
  /** Header line of the tooltip. */
  tooltipTitle: (x: number) => string
  endLabels: boolean
  dualAxis?: boolean
  /** Step lines (prices that hold until the next change). */
  step?: boolean
  /** Horizontal reference line (e.g. 100 for indexed charts). */
  refLine?: number
  /** Vertical event markers. Labels run along the line in framed (PNG) charts, where there is no list beside them. */
  markers?: { x: number; label: string }[]
  /** For PNG export: title, subtitle and footer drawn into the canvas. */
  frame?: { title: string; subtitle: string; footer: string }
  animation?: boolean
  /** Approximate plot height in px, used to push overlapping end labels apart. */
  plotHeight?: number
}

const mono = (lang: Lang) => (lang === 'bn' ? "'Hind Siliguri', sans-serif" : "'JetBrains Mono Variable', ui-monospace, monospace")
const sans = (lang: Lang) => (lang === 'bn' ? "'Hind Siliguri', sans-serif" : "'Inter Variable', ui-sans-serif, sans-serif")

const alpha = (hex: string, a: number) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return hex
  const n = parseInt(m[1], 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

/** ECharts-style "nice" step (1, 2, 3, 5 × 10^n). */
function niceStep(x: number): number {
  if (!(x > 0)) return 1
  const p = 10 ** Math.floor(Math.log10(x))
  const f = x / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 3 ? 3 : f <= 5 ? 5 : 10) * p
}

/**
 * Vertical pixel offsets so end labels do not collide. ECharts' moveOverlap works only
 * within one series, so we estimate the y scale (rounded the way ECharts rounds it) and
 * spread the last points at least `gap` px apart, keeping their order.
 */
export function endLabelOffsets(lastValues: (number | null)[], allValues: number[], plotHeight: number, gap = 15): number[] {
  const out = lastValues.map(() => 0)
  if (!allValues.length) return out
  const lo = Math.min(0, ...allValues)
  const hi = Math.max(...allValues)
  const step = niceStep((hi - lo) / 4)
  const max = Math.ceil(hi / step) * step
  const min = lo < 0 ? Math.floor(lo / step) * step : 0
  const px = (v: number) => ((v - min) / (max - min || 1)) * plotHeight
  const placed = lastValues
    .map((v, i) => ({ i, y: v == null ? NaN : px(v) }))
    .filter((x) => !Number.isNaN(x.y))
    .sort((a, b) => a.y - b.y)
    .map((x) => ({ ...x, p: x.y }))
  for (let k = 1; k < placed.length; k++) if (placed[k].p - placed[k - 1].p < gap) placed[k].p = placed[k - 1].p + gap
  // re-centre the block so labels move symmetrically around the data
  const shift = placed.length ? placed.reduce((acc, x) => acc + (x.p - x.y), 0) / placed.length : 0
  for (const x of placed) out[x.i] = -(x.p - shift - x.y) || 0 // screen y grows downwards; no -0
  return out
}

const hasGaps = (data: [number | string, number][]) =>
  data.some((d, i) => i > 0 && typeof d[0] === 'number' && (d[0] as number) - (data[i - 1][0] as number) > 1)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** Builds an ECharts option in the site's editorial style: recessive axes, direct labels, crosshair tooltip. */
export function buildOption(o: BuildOptions): Record<string, unknown> {
  const { pal, lang } = o
  const isBar = o.kind === 'bar' && o.series.length === 1
  const framed = !!o.frame
  const markers = o.markers?.length
    ? o.markers.map((m) => ({
        xAxis: m.x,
        lineStyle: { color: pal.muted, type: [3, 3], width: 1, opacity: 0.7 },
        label: {
          show: true,
          formatter: () => m.label,
          position: framed ? 'insideEndTop' : 'end',
          distance: framed ? 4 : 3,
          color: pal.muted,
          fontFamily: framed ? sans(lang) : mono(lang),
          fontSize: 11,
        },
      }))
    : null
  const rightPad = o.endLabels ? (lang === 'bn' ? 104 : 96) : 16
  const offsets =
    o.endLabels && !o.dualAxis && o.series.length > 1
      ? endLabelOffsets(
          o.series.map((s) => s.data.at(-1)?.[1] ?? null),
          o.series.flatMap((s) => s.data.map((d) => d[1])),
          o.plotHeight ?? (o.frame ? 431 : 340),
        )
      : o.series.map(() => 0)

  const yAxis = (i: 0 | 1) => ({
    type: 'value',
    position: i === 0 ? 'left' : 'right',
    scale: false,
    splitNumber: 4,
    axisLine: { show: !!o.dualAxis, lineStyle: { color: o.dualAxis ? o.series.find((s) => (s.yAxisIndex ?? 0) === i)?.color : pal.line } },
    axisTick: { show: false },
    splitLine: { show: i === 0, lineStyle: { color: pal.line, type: [3, 4] } },
    axisLabel: {
      color: o.dualAxis ? o.series.find((s) => (s.yAxisIndex ?? 0) === i)?.color : pal.muted,
      fontFamily: mono(lang),
      fontSize: 11,
      formatter: (v: number) => o.axisFormat(v, i),
    },
  })

  const option: Record<string, unknown> = {
    animation: o.animation ?? true,
    animationDuration: 500,
    backgroundColor: framed ? pal.surface : 'transparent',
    textStyle: { fontFamily: sans(lang), color: pal.text },
    grid: framed
      ? { left: 72, right: rightPad + 24, top: 120, bottom: 84, containLabel: false }
      : { left: 8, right: rightPad, top: markers ? 24 : 16, bottom: 8, containLabel: true },
    xAxis: {
      type: o.x === 'year' ? 'value' : 'time',
      min: 'dataMin',
      max: 'dataMax',
      minInterval: o.x === 'year' ? 1 : undefined,
      splitNumber: 6,
      axisLine: { lineStyle: { color: pal.lineStrong } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisPointer: { show: true, type: 'line', lineStyle: { color: pal.lineStrong }, label: { show: false } },
      axisLabel: { color: pal.muted, fontFamily: mono(lang), fontSize: 11, hideOverlap: true, formatter: (v: number) => o.xFormat(v) },
    },
    yAxis: o.dualAxis ? [yAxis(0), yAxis(1)] : yAxis(0),
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: pal.surface2,
      borderColor: pal.lineStrong,
      borderWidth: 1,
      padding: [10, 12],
      textStyle: { color: pal.text, fontFamily: sans(lang), fontSize: 12 },
      extraCssText: 'border-radius:14px;box-shadow:0 18px 40px -18px rgba(0,0,0,.6);',
      formatter: (params: unknown) => {
        const ps = (Array.isArray(params) ? params : [params]) as { seriesIndex: number; value: [number, number]; axisValue: number }[]
        if (!ps.length) return ''
        const x = typeof ps[0].value[0] === 'number' ? ps[0].value[0] : Date.parse(String(ps[0].value[0]))
        const rows = ps
          .map((p) => ({ s: o.series[p.seriesIndex], v: p.value[1] }))
          .filter((r) => r.s && r.v != null)
          .sort((a, b) => b.v - a.v)
          .map(
            (r) =>
              `<div style="display:flex;align-items:center;gap:8px;justify-content:space-between;min-width:180px">` +
              `<span style="display:flex;align-items:center;gap:6px;color:${pal.muted}"><span style="width:8px;height:8px;border-radius:9px;background:${r.s.color}"></span>${esc(r.s.label)}</span>` +
              `<b style="font-family:${mono(lang)};font-weight:600;color:${pal.text}">${esc(o.format(r.v, r.s.yAxisIndex ?? 0))}</b></div>`,
          )
          .join('')
        return `<div style="font-family:${mono(lang)};font-size:11px;letter-spacing:.08em;color:${pal.faint};margin-bottom:6px">${esc(o.tooltipTitle(x))}</div>${rows}`
      },
    },
    series: o.series.map((s, si) => {
      const base = {
        name: s.label,
        data: s.data,
        yAxisIndex: s.yAxisIndex ?? 0,
        emphasis: { focus: 'series' },
        z: s.primary ? 3 : 2,
      }
      if (isBar) {
        return {
          ...base,
          type: 'bar',
          barMaxWidth: 18,
          itemStyle: {
            borderRadius: 4,
            color: (p: { value: [number, number] }) => (p.value[1] < 0 ? pal.bdRed : s.color),
          },
          ...(markers && { markLine: { silent: true, symbol: 'none', data: markers } }),
        }
      }
      return {
        ...base,
        type: 'line',
        step: o.step && !s.sparse ? 'end' : false,
        // Sparse series (survey years) show their real observations as dots.
        showSymbol: s.sparse || s.data.length <= 2 || (o.x === 'year' && hasGaps(s.data)),
        symbol: 'circle',
        symbolSize: 8,
        smooth: false,
        connectNulls: true,
        lineStyle: s.sparse
          ? { width: 1.5, color: s.color, opacity: 0.45, type: [4, 4] }
          : { width: s.primary ? 3 : 2, color: s.color, type: s.dashed ? [6, 5] : 'solid' },
        itemStyle: { color: s.color, borderColor: pal.surface, borderWidth: 2 },
        areaStyle:
          o.kind === 'area' && o.series.length === 1
            ? {
                color: {
                  type: 'linear',
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: alpha(s.color, 0.32) },
                    { offset: 1, color: alpha(s.color, 0) },
                  ],
                },
              }
            : undefined,
        endLabel: o.endLabels
          ? {
              show: true,
              formatter: () => s.label,
              color: s.primary ? pal.text : pal.muted,
              fontWeight: s.primary ? 600 : 400,
              fontSize: 12,
              distance: 8,
              offset: [0, offsets[si]],
            }
          : undefined,
        markLine:
          (o.refLine != null || markers) && s === o.series[0]
            ? {
                silent: true,
                symbol: 'none',
                label: { show: false },
                lineStyle: { color: pal.lineStrong, type: 'solid', width: 1 },
                data: [...(o.refLine != null ? [{ yAxis: o.refLine }] : []), ...(markers ?? [])],
              }
            : undefined,
      }
    }),
  }

  if (framed) {
    option.title = {
      text: o.frame!.title,
      subtext: o.frame!.subtitle,
      left: 48,
      top: 36,
      textStyle: { color: pal.text, fontSize: 30, fontWeight: 700, fontFamily: lang === 'bn' ? sans(lang) : "'Bricolage Grotesque Variable', sans-serif" },
      subtextStyle: { color: pal.muted, fontSize: 16, fontFamily: sans(lang) },
      itemGap: 10,
    }
    option.graphic = [
      {
        type: 'text',
        left: 48,
        bottom: 28,
        style: { text: o.frame!.footer, fill: pal.muted, font: `13px ${sans(lang)}` },
      },
      {
        type: 'text',
        right: 48,
        bottom: 28,
        style: { text: 'data.baniamin.com', fill: pal.text, font: `600 13px ${mono('en')}` },
      },
      {
        type: 'rect',
        left: 0,
        top: 0,
        shape: { width: 1200, height: 6 },
        style: {
          fill: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 1,
            y2: 0,
            colorStops: [
              { offset: 0, color: '#7c6cff' },
              { offset: 0.5, color: '#5b8cff' },
              { offset: 1, color: '#22d3ee' },
            ],
          },
        },
      },
    ]
  }
  return option
}
