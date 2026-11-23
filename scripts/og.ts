// Generates 1200×630 Open Graph images into public/og/ (committed, so builds need nothing extra).
// Run: npm run og   (after adding or renaming an indicator)
// The cards carry the indicator name and topic only, never numbers, so they can't go stale.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import satori from 'satori'
import { Resvg } from '@resvg/resvg-js'
import { INDICATORS, TOPICS } from '../shared/indicators.ts'

const require = createRequire(import.meta.url)
const font = (pkg: string, file: string) => readFileSync(require.resolve(`${pkg}/files/${file}`))
const fonts = [
  { name: 'Bricolage', data: font('@fontsource/bricolage-grotesque', 'bricolage-grotesque-latin-700-normal.woff'), weight: 700 as const },
  { name: 'Inter', data: font('@fontsource/inter', 'inter-latin-400-normal.woff'), weight: 400 as const },
  { name: 'Inter', data: font('@fontsource/inter', 'inter-latin-600-normal.woff'), weight: 600 as const },
]

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } }
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } })

const logo = (): Node => ({
  type: 'svg',
  props: {
    width: 64,
    height: 64,
    viewBox: '0 0 64 64',
    children: [
      { type: 'defs', props: { children: { type: 'linearGradient', props: { id: 'g', x1: 0, y1: 0, x2: 64, y2: 64, gradientUnits: 'userSpaceOnUse', children: [
        { type: 'stop', props: { offset: '0', stopColor: '#7c6cff' } },
        { type: 'stop', props: { offset: '0.5', stopColor: '#5b8cff' } },
        { type: 'stop', props: { offset: '1', stopColor: '#22d3ee' } },
      ] } } } },
      { type: 'rect', props: { width: 64, height: 64, rx: 18, fill: 'url(#g)' } },
      { type: 'rect', props: { x: 13, y: 34, width: 7, height: 17, rx: 3.5, fill: '#fff', fillOpacity: 0.55 } },
      { type: 'rect', props: { x: 24, y: 27, width: 7, height: 24, rx: 3.5, fill: '#fff', fillOpacity: 0.7 } },
      { type: 'rect', props: { x: 35, y: 20, width: 7, height: 31, rx: 3.5, fill: '#fff', fillOpacity: 0.85 } },
      { type: 'circle', props: { cx: 48, cy: 17, r: 6, fill: '#f42a41', stroke: '#fff', strokeWidth: 2.5 } },
    ],
  },
})

function card(eyebrow: string, title: string, sub: string): Node {
  return h(
    'div',
    {
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      boxSizing: 'border-box',
      padding: '64px 72px',
      backgroundColor: '#07080d',
      backgroundImage:
        'radial-gradient(circle at 18% 12%, rgba(124,108,255,0.35), transparent 45%), radial-gradient(circle at 88% 6%, rgba(34,211,238,0.22), transparent 40%)',
      color: '#eef0f8',
      fontFamily: 'Inter',
    },
    [
      h('div', { position: 'absolute', left: 0, top: 0, width: 1200, height: 8, backgroundImage: 'linear-gradient(90deg, #7c6cff, #5b8cff, #22d3ee)' }),
      h('div', { display: 'flex', alignItems: 'center', gap: 20 }, [
        logo(),
        h('div', { fontFamily: 'Bricolage', fontSize: 34, fontWeight: 700 }, 'Bangladesh in Data'),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: 18 }, [
        h('div', { fontSize: 22, letterSpacing: 4, textTransform: 'uppercase', color: '#a4a9c0' }, eyebrow),
        h('div', { fontFamily: 'Bricolage', fontSize: title.length > 40 ? 64 : 80, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2 }, title),
        h('div', { fontSize: 28, color: '#a4a9c0', maxWidth: 1000 }, sub),
      ]),
      h('div', { display: 'flex', width: 1056, justifyContent: 'space-between', alignItems: 'center', fontSize: 22, color: '#a4a9c0' }, [
        h('div', { display: 'flex' }, 'Open data · World Bank (CC BY 4.0) · Interactive charts, CSV & embeds'),
        h('div', { display: 'flex', fontWeight: 600, color: '#eef0f8' }, 'data.baniamin.com'),
      ]),
    ],
  )
}

async function render(file: string, node: Node) {
  const svg = await satori(node as never, { width: 1200, height: 630, fonts })
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  writeFileSync(file, png)
}

mkdirSync('public/og', { recursive: true })
const topic = (id: string) => TOPICS.find((t) => t.id === id)!.name.en
for (const i of INDICATORS) {
  await render(`public/og/${i.id}.png`, card(`Bangladesh · ${topic(i.topic)}`, i.short.en, i.blurb.en))
}
await render('public/og/default.png', card('Open data, charted and cited', 'Bangladesh, in numbers you can check', 'GDP, remittances, the taka, inflation, fuel prices, population and more, compared with its neighbours.'))
await render('public/og/fuel.png', card('Bangladesh · Money & Prices', 'Fuel prices', 'Octane, petrol, diesel, kerosene and LPG: every verified change, with a source for each.'))
console.log(`wrote ${INDICATORS.length + 2} images to public/og/`)

// Apple touch icon from the same mark.
const icon = await satori(h('div', { width: 180, height: 180, display: 'flex' }, [{ ...logo(), props: { ...logo().props, width: 180, height: 180 } }]) as never, { width: 180, height: 180, fonts })
writeFileSync('public/apple-touch-icon.png', new Resvg(icon).render().asPng())
