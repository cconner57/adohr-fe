import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { usePetStore } from '../pets'

describe('usePetStore public visibility filtering', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('excludes pets with hideFromPublicWebsite true from fetchPets results', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        pets: [
          {
            id: 'visible-1',
            name: 'Mochi',
            species: 'cat',
            status: 'available',
            profileSettings: { hideFromPublicWebsite: false },
          },
          {
            id: 'hidden-1',
            name: 'Secret',
            species: 'cat',
            status: 'available',
            profileSettings: { hideFromPublicWebsite: true },
          },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const store = usePetStore()
    await store.fetchPets(true)

    expect(store.currentPets.map((p) => p.id)).toEqual(['visible-1'])
  })

  it('returns null from fetchPetDetail when pet has hideFromPublicWebsite true', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        pet: {
          id: 'hidden-1',
          name: 'Secret',
          species: 'cat',
          status: 'available',
          profileSettings: { hideFromPublicWebsite: true },
        },
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const store = usePetStore()
    const detail = await store.fetchPetDetail('hidden-1')

    expect(detail).toBeNull()
  })
})
