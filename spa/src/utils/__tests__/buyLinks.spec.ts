import { describe, it, expect } from 'vitest'
import { buyLinks } from '../buyLinks'

describe('buyLinks', () => {
  it('returns a link for each store, in a stable order', () => {
    expect(buyLinks('It').map((link) => link.label)).toEqual(['Amazon', 'iBooks', 'Play Store'])
  })

  it('puts the title into each store search URL', () => {
    for (const { href } of buyLinks('It')) {
      expect(href).toMatch(/^https:\/\//)
      expect(new URL(href).search).toContain('It')
    }
  })

  it('URL-encodes the title', () => {
    const links = buyLinks("Salem's Lot & More")

    for (const { href } of links) {
      expect(href).toContain(encodeURIComponent("Salem's Lot & More"))
      // the raw ampersand must not leak into the query string as a new parameter
      expect(href).not.toContain('Lot & More')
    }
  })
})
