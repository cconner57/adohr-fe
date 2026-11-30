import { beforeEach, describe, expect, it } from 'vitest'

import {
  applyRouteSeo,
  applySeoMeta,
  removeStructuredData,
  setStructuredData,
} from '../useSeoMeta'

describe('useSeoMeta', () => {
  beforeEach(() => {
    document.head.innerHTML = '<title>Default</title><meta name="description" content="Default">'
  })

  it('sets unique title, description, canonical, and Open Graph tags for known routes', () => {
    applyRouteSeo('/adopt/cats')

    expect(document.title).toContain('Adoptable Cats & Kittens')
    expect(
      document.head.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toBe('https://adohr.org/adopt/cats')
    expect(
      document.head.querySelector('meta[property="og:url"]')?.getAttribute('content'),
    ).toBe('https://adohr.org/adopt/cats')
    expect(
      document.head.querySelector('meta[name="robots"]'),
    ).toBeNull()
  })

  it('strips query parameters from canonical URLs and marks utility/404 pages noindex', () => {
    applyRouteSeo('/adopt?filter=weekend')
    expect(
      document.head.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    ).toBe('https://adohr.org/adopt')

    applyRouteSeo('/pet-adoption/milo-123')
    expect(
      document.head.querySelector('meta[name="robots"]')?.getAttribute('content'),
    ).toBe('noindex, nofollow')

    applyRouteSeo('/unknown-page', true)
    expect(document.title).toContain('Page Not Found')
    expect(
      document.head.querySelector('meta[name="robots"]')?.getAttribute('content'),
    ).toBe('noindex, nofollow')

    applyRouteSeo('/about')
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })

  it('upserts and removes JSON-LD structured data cleanly', () => {
    applySeoMeta({
      title: 'Adopt Milo — Tabby Cat | A Dream of Home Rescue',
      description: 'Meet Milo at ADOHR.',
      canonicalPath: '/adopt/milo',
      ogType: 'profile',
    })
    setStructuredData('pet-detail', {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
    })

    const ld = document.head.querySelector('script[data-seo-ld="pet-detail"]')
    expect(ld).not.toBeNull()
    expect(ld?.textContent).toContain('ProfilePage')

    removeStructuredData('pet-detail')
    expect(document.head.querySelector('script[data-seo-ld="pet-detail"]')).toBeNull()
  })
})
