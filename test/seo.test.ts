import { describe, expect, it } from 'vitest'
import { INDICATORS, TOPICS } from '../shared/indicators'
import { escapeAttr, metaFor, sitemap } from '../worker/seo'

const O = 'https://data.baniamin.com'

describe('metaFor', () => {
  it('gives every indicator its own title, description, OG image and Dataset JSON-LD', () => {
    const titles = new Set<string>()
    for (const i of INDICATORS) {
      const m = metaFor(`/indicator/${i.id}`, O)!
      expect(m.title).toContain(i.short.en)
      expect(m.description.length).toBeGreaterThan(60)
      expect(m.image).toBe(`/og/${i.id}.png`)
      expect(m.jsonLd?.['@type']).toBe('Dataset')
      titles.add(m.title)
    }
    expect(titles.size).toBe(INDICATORS.length)
  })
  it('handles topics, fixed pages, trailing slashes and unknown paths', () => {
    expect(metaFor('/topic/economy/', O)?.title).toMatch(/^Economy/)
    expect(metaFor('/fuel', O)?.title).toMatch(/Fuel prices/)
    expect(metaFor('/indicator/nope', O)).toBeNull()
    expect(metaFor('/topic/nope', O)).toBeNull()
    expect(metaFor('/random', O)).toBeNull()
  })
  it('escapes attributes', () => {
    expect(escapeAttr('a "b" <c> & d')).toBe('a &quot;b&quot; &lt;c&gt; &amp; d')
  })
  it('lists all pages in the sitemap', () => {
    const xml = sitemap(O, '2026-11-23')
    expect(xml).toContain(`${O}/indicator/remittances`)
    expect(xml.match(/<url>/g)?.length).toBe(INDICATORS.length + TOPICS.length + 5)
  })
})
