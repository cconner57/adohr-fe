import { mount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import PetItem from '../PetItem.vue'

vi.mock('@/composables/useFavorites', () => ({
  useFavorites: () => ({
    isFavorite: () => false,
    toggleFavorite: vi.fn(),
  }),
}))

vi.mock('@/composables/useMetrics', () => ({
  useMetrics: () => ({
    submitMetric: vi.fn(),
  }),
}))

describe('PetItem.vue', () => {
  it('renders crawlable RouterLink anchors to /adopt/:id and descriptive alt text', () => {
    const wrapper = mount(PetItem, {
      props: {
        id: 'milo-cat',
        name: 'Milo',
        capsules: ['Young', 'Male', 'Tabby'],
        photo: 'pets/milo/main.jpg',
      },
      global: {
        stubs: {
          RouterLink: RouterLinkStub,
        },
      },
    })

    const links = wrapper.findAllComponents(RouterLinkStub)
    expect(links.length).toBeGreaterThanOrEqual(2)
    for (const link of links) {
      expect(link.props('to')).toBe('/adopt/milo-cat')
    }

    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('alt')).toContain('Milo')
    expect(img.attributes('alt')).toContain('A Dream of Home Rescue')
    expect(wrapper.find('.fav-btn').exists()).toBe(true)
  })
})
