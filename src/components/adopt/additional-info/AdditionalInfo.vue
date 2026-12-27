<script setup lang="ts">
import { computed } from 'vue'

import type { IPet } from '../../../models/common.ts'
import { getPetPlacementFlags, getPetSpecialNeeds } from '../../../utils/petNormalizer'

const props = defineProps<{
  pet: IPet
}>()

const specialNeedsInfo = computed(() => getPetSpecialNeeds(props.pet))
const placementFlags = computed(() => getPetPlacementFlags(props.pet))
const placementRequirementText = computed(() => {
  const parts: string[] = []
  if (placementFlags.value.mustGoWithAnotherPet && placementFlags.value.mustGoWithAnotherText) {
    parts.push(placementFlags.value.mustGoWithAnotherText)
  }
  if (placementFlags.value.prefersToBeAlone) {
    parts.push('Prefers to be alone')
  }
  return parts.join(' · ')
})

const isSpayedOrNeutered = (pet: IPet) => {
  const sex = pet?.sex?.trim().toLowerCase()
  if (sex === 'male') return 'Neutered'
  if (sex === 'female') return 'Spayed'
  return 'Spayed/Neutered'
}

const healthSummaryText = computed(() => {
  if (
    props.pet.medical?.spayedOrNeutered !== undefined &&
    props.pet.medical?.spayedOrNeutered !== null
  ) {
    const term = isSpayedOrNeutered(props.pet)
    return props.pet.medical.spayedOrNeutered ? term : `Not ${term}`
  }

  return 'N/A'
})

const normalizedBreed = computed(() => {
  const breed = props.pet.physical?.breed
  if (!breed) return 'N/A'

  const normalized = breed.trim().toLowerCase()
  if (normalized === 'unknown') return 'Unknown'
  if (normalized === 'mix') return 'Mix'

  return breed
})

const formattedColor = computed(() => {
  const primary = props.pet.physical?.color?.trim() || ''
  const rawSecondary = props.pet.physical?.secondaryColor?.trim() || ''
  const secondary = rawSecondary.toLowerCase() === 'none' ? '' : rawSecondary

  if (primary && secondary && primary.toLowerCase() !== secondary.toLowerCase()) {
    return `${primary} & ${secondary}`
  }

  return primary || secondary || 'N/A'
})

const isCat = computed(() => props.pet.species?.trim().toLowerCase() === 'cat')

const trainingLabel = computed(() => (isCat.value ? 'Litter Box Trained' : 'House-trained'))

const trainingText = computed(() => {
  const value = isCat.value
    ? props.pet.behavior?.isLitterBoxTrained
    : props.pet.behavior?.isHouseTrained
  if (value === true) return 'Yes'
  if (value === false) return 'No'
  return 'N/A'
})
</script>

<template>
  <div class="adopt-detail__additional-info">
    <div class="adopt-detail__additional-info__item">
      <p>Breed</p>
      <p>{{ normalizedBreed }}</p>
    </div>
    <div class="adopt-detail__additional-info__item">
      <p>Color</p>
      <p>{{ formattedColor }}</p>
    </div>
    <div class="adopt-detail__additional-info__item">
      <p>Size</p>
      <p>{{ pet.physical?.size ?? 'N/A' }}</p>
    </div>
    <div class="adopt-detail__additional-info__item">
      <p>{{ trainingLabel }}</p>
      <p>{{ trainingText }}</p>
    </div>
    <div class="adopt-detail__additional-info__item">
      <p>Health</p>
      <p>{{ healthSummaryText }}</p>
    </div>
    <div v-if="specialNeedsInfo.specialNeedsText" class="adopt-detail__additional-info__item">
      <p>Special Needs</p>
      <p>{{ specialNeedsInfo.specialNeedsText }}</p>
    </div>
    <div v-if="placementRequirementText" class="adopt-detail__additional-info__item">
      <p>Home Requirement</p>
      <p>{{ placementRequirementText }}</p>
    </div>
    <div
      v-if="pet.medical?.currentMedications && pet.medical.currentMedications.length > 0"
      class="adopt-detail__additional-info__item"
    >
      <p>Medications</p>
      <p>{{ pet.medical.currentMedications.join(', ') }}</p>
    </div>
    <div class="adopt-detail__additional-info__item">
      <p>Adoption Fee</p>
      <p v-if="pet.sponsored?.isSponsored" class="sponsored-fee">Sponsored — $0</p>
      <p v-else>{{ pet?.adoption?.fee != null ? '$' + pet.adoption.fee : '—' }}</p>
    </div>
  </div>
</template>

<style scoped lang="css">
.adopt-detail__additional-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0;
  max-height: none;

  @media (width <= 440px) {
    flex-direction: column;
    align-items: stretch;

    p {
      font-size: 0.9rem;
      line-height: 1.5;
      text-wrap: wrap;
    }

    p:last-child {
      text-wrap: wrap;
      width: auto;
      flex: 1;
    }
  }
}

.adopt-detail__additional-info__item {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  padding: 8px 0;
  border-bottom: 1px solid var(--line-ink, oklch(from var(--text-primary) l c h / 16%));

  &:first-child {
    border-top: 1px solid var(--line-ink-strong, oklch(from var(--text-primary) l c h / 32%));
  }

  p {
    text-transform: capitalize;
    text-align: left;
  }

  & p:first-child {
    width: 200px;
    flex-shrink: 0;
    font-family: ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace;
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--text-secondary);

    @media (width <= 440px) {
      width: 110px;
      margin-right: 12px;
    }
  }

  & p:last-child {
    font-size: 0.88rem;
    font-weight: 600;
    line-height: 1.45;
    width: 300px;

    &.sponsored-fee {
      color: oklch(from var(--color-warning) 42% 0.12 h);
    }

    @media (width <= 440px) {
      font-size: 0.84rem;
      width: auto;
      flex: 1;
    }
  }
}
</style>
