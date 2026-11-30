import { beforeEach, describe, expect, it } from 'vitest'

import {
  R2_PUBLIC_ORIGIN,
  resolvePublicPetPhotoUrl,
  unwrapPublicPetListPayload,
  unwrapPublicPetPayload,
} from '../../constants/seo'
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

  it('unwraps public pet and list payloads and strips pets/ prefix for R2 URLs', () => {
    const pet = unwrapPublicPetPayload({
      data: {
        id: '772e04bb485eab9f6bfadeea05f1e471',
        slug: 'albie-772e0',
        name: 'Albie',
        photos: [
          {
            url: 'pets/772e04bb485eab9f6bfadeea05f1e471/photos/albie.jpg',
            isPrimary: true,
          },
        ],
      },
    })

    expect(pet?.name).toBe('Albie')
    expect(resolvePublicPetPhotoUrl(pet!)).toBe(
      `${R2_PUBLIC_ORIGIN}/772e04bb485eab9f6bfadeea05f1e471/photos/albie.jpg`,
    )

    const pets = unwrapPublicPetListPayload({
      data: [
        { id: '1', slug: 'achilles-a94eb', name: 'Achilles' },
        { id: '2', slug: 'albie-772e0', name: 'Albie' },
      ],
    })
    expect(pets).toHaveLength(2)
    expect(pets[0]?.slug).toBe('achilles-a94eb')
  })
})
