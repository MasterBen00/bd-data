export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const downloadText = (text: string, filename: string, type = 'text/csv;charset=utf-8') =>
  // BOM so Excel opens UTF-8 (Bangla, en dashes) correctly.
  downloadBlob(new Blob(['﻿' + text], { type }), filename)

/** Renders an ECharts option off-screen at 1200×675 (2×) and downloads it as PNG. */
export async function downloadChartPng(option: Record<string, unknown>, filename: string) {
  const echarts = (await import('../charts/echarts')).default
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1200px;height:675px;'
  document.body.appendChild(host)
  try {
    await document.fonts?.ready
    const chart = echarts.init(host, undefined, { renderer: 'canvas', width: 1200, height: 675, devicePixelRatio: 2 })
    chart.setOption({ ...option, animation: false })
    const url = chart.getDataURL({ type: 'png', pixelRatio: 2 })
    chart.dispose()
    // decode by hand: fetch(data:) would be blocked by the CSP connect-src
    const bin = atob(url.split(",")[1])
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const blob = new Blob([bytes], { type: "image/png" })
    downloadBlob(blob, filename)
  } finally {
    host.remove()
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
