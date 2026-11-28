import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useAdoptionStore } from '../../../../stores/adoption'
import ButtonToggle from '../../../common/ui/ButtonToggle.vue'
import CurrentPetsSection from '../CurrentPetsSection.vue'
import OtherSection from '../OtherSection.vue'
import PastPetsSection from '../PastPetsSection.vue'

describe('Adoption Yes/No ButtonToggle fields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('uses Yes/No ButtonToggle for 4.1 Current Pets in Household', async () => {
    const store = useAdoptionStore()
    const wrapper = mount(CurrentPetsSection, {
      props: { handleBlur: () => {} },
    })

    const toggle = wrapper.findComponent(ButtonToggle)
    expect(toggle.exists()).toBe(true)
    expect(toggle.text()).toContain('Do you currently have any pets in your home?')

    const buttons = toggle.findAll('button')
    expect(buttons.map((b) => b.text())).toEqual(['Yes', 'No'])

    await buttons[1]!.trigger('click')
    expect(store.formState.currentlyHavePets).toBe('No')

    await buttons[0]!.trigger('click')
    expect(store.formState.currentlyHavePets).toBe('Yes')
  })

  it('uses Yes/No ButtonToggle for 5.1 Past Pets in Household', async () => {
    const store = useAdoptionStore()
    const wrapper = mount(PastPetsSection, {
      props: { handleBlur: () => {} },
    })

    const toggle = wrapper.findComponent(ButtonToggle)
    expect(toggle.exists()).toBe(true)
    expect(toggle.text()).toContain('Did you have pets in the past?')

    const buttons = toggle.findAll('button')
    expect(buttons.map((b) => b.text())).toEqual(['Yes', 'No'])

    await buttons[1]!.trigger('click')
    expect(store.formState.ownPetsBefore).toBe('No')

    await buttons[0]!.trigger('click')
    expect(store.formState.ownPetsBefore).toBe('Yes')
  })

  it('uses Yes/No ButtonToggles instead of text inputs for affordability questions in OtherSection', async () => {
    const store = useAdoptionStore()
    const wrapper = mount(OtherSection, {
      props: { handleBlur: () => {}, animalLabel: 'cat' },
    })

    const toggles = wrapper.findAllComponents(ButtonToggle)
    const vetToggle = toggles.find((t) =>
      t.text().includes('Can you afford regular veterinary care for this cat'),
    )
    const emergencyToggle = toggles.find((t) =>
      t.text().includes('Can you afford serious injury or illness costs ($1000 or more)?'),
    )

    expect(vetToggle).toBeDefined()
    expect(emergencyToggle).toBeDefined()

    await vetToggle!.findAll('button')[0]!.trigger('click')
    await emergencyToggle!.findAll('button')[1]!.trigger('click')

    expect(store.formState.affordVetCare).toBe('Yes')
    expect(store.formState.affordEmergencyCost).toBe('No')
  })
})
