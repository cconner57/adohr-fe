<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AdoptDetail from '@/components/adopt/adopt-view/AdoptDetail.vue'
import AdoptDetailSkeleton from '@/components/adopt/adopt-view/AdoptDetailSkeleton.vue'
import { useMetrics } from '@/composables/useMetrics'
import {
  applySeoMeta,
  removeStructuredData,
  resolvePublicPhotoUrl,
  setStructuredData,
} from '@/composables/useSeoMeta'
import { buildCanonicalUrl, SITE_ORIGIN } from '@/constants/seo'
import type { IPet } from '@/models/common'
import { usePetStore } from '@/stores/pets'

const props = defineProps<{
  id?: string
}>()

const route = useRoute()
const router = useRouter()
const store = usePetStore()

const petId = computed(() => (props.id ?? (route.params.id as string | undefined) ?? '').trim())
const pet = ref<IPet | null>(null)
const isLoading = ref(true)
const loadError = ref<string | null>(null)
let activeLoadToken = 0

const stripText = (value: string): string => {
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const syncPetSeo = (resolvedPet: IPet | null, missing: boolean) => {
  if (missing) {
    removeStructuredData('pet-detail')
    applySeoMeta({
      title: 'Pet Not Found | A Dream of Home Rescue',
      description: 'This pet may have already been adopted or the profile link is out of date.',
      canonicalPath: '/adopt',
      robots: 'noindex, nofollow',
    })
    return
  }
  if (!resolvedPet) return

  const slugOrId = (resolvedPet.slug || resolvedPet.id || petId.value).trim()
  const speciesLabel = resolvedPet.species === 'dog' ? 'Dog' : 'Cat'
  const breedLabel = resolvedPet.physical?.breed?.trim() || ''
  const descriptor = breedLabel ? `${breedLabel} ${speciesLabel}` : speciesLabel
  const title = `Adopt ${resolvedPet.name} — ${descriptor} | A Dream of Home Rescue`
  const rawBio = stripText(
    resolvedPet.descriptions?.primary ||
      resolvedPet.descriptions?.fun ||
      resolvedPet.descriptions?.spotlight ||
      resolvedPet.descriptions?.behavioral ||
      '',
  )
  const fallbackDesc = `Meet ${resolvedPet.name}, an adoptable ${descriptor.toLowerCase()} at A Dream of Home Rescue in Pasadena & Southern California.`
  const description = rawBio
    ? `${resolvedPet.name}: ${rawBio.slice(0, 145)}${rawBio.length > 145 ? '…' : ''}`
    : fallbackDesc
  const primaryPhoto =
    resolvedPet.photos?.find((p) => p.isPrimary)?.url || resolvedPet.photos?.[0]?.url || ''
  const imageUrl = resolvePublicPhotoUrl(primaryPhoto)
  const canonicalPath = `/adopt/${slugOrId}`
  const canonicalUrl = buildCanonicalUrl(canonicalPath)

  applySeoMeta({
    title,
    description,
    canonicalPath,
    ogType: 'profile',
    ogImage: imageUrl,
  })

  setStructuredData('pet-detail', {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Adopt', item: `${SITE_ORIGIN}/adopt` },
          { '@type': 'ListItem', position: 3, name: resolvedPet.name, item: canonicalUrl },
        ],
      },
      {
        '@type': 'ProfilePage',
        mainEntity: {
          '@type': 'Thing',
          name: resolvedPet.name,
          description,
          image: imageUrl,
          url: canonicalUrl,
        },
      },
    ],
  })
}

const loadPetDetail = async () => {
  const targetId = petId.value
  const requestToken = ++activeLoadToken
  loadError.value = null

  if (!targetId) {
    pet.value = null
    isLoading.value = false
    syncPetSeo(null, true)
    return
  }

  isLoading.value = true
  try {
    const resolved = await store.fetchPetDetail(targetId)
    if (requestToken !== activeLoadToken) return
    pet.value = resolved
    syncPetSeo(resolved, !resolved)
    if (resolved) {
      void useMetrics().submitMetric('pet_view', {
        petId: resolved.id,
        species: resolved.species,
      })
    }
  } catch (err: unknown) {
    if (requestToken !== activeLoadToken) return
    pet.value = null
    loadError.value =
      err instanceof Error ? err.message : 'Unable to load this pet profile right now.'
  } finally {
    if (requestToken === activeLoadToken) {
      isLoading.value = false
    }
  }
}

watch(
  petId,
  () => {
    void loadPetDetail()
  },
  { immediate: true },
)

onUnmounted(() => {
  removeStructuredData('pet-detail')
})
</script>

<template>
  <div class="adopt">
    <div class="content-wrapper">
      <div aria-live="polite">
        <AdoptDetailSkeleton v-if="isLoading" />

        <div v-else-if="loadError" class="empty-state error-state" role="alert">
          <div class="empty-icon-wrap error-icon-wrap" aria-hidden="true">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <h2>Unable to load pet profile</h2>
          <p>{{ loadError }}</p>
          <div class="empty-actions">
            <button type="button" class="reset-btn retry-btn" @click="loadPetDetail">
              Try again
            </button>
            <button type="button" class="reset-btn secondary" @click="router.push('/adopt')">
              Browse Adoptable Pets
            </button>
          </div>
        </div>

        <AdoptDetail v-else-if="pet" :pet="pet" />

        <div v-else class="empty-state">
          <div class="empty-icon-wrap" aria-hidden="true">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="currentColor">
              <g transform="translate(8, 14.2) rotate(-14) scale(0.85)">
                <ellipse cx="0" cy="2.5" rx="3.4" ry="2.7" />
                <circle cx="-4" cy="-1.4" r="1.4" />
                <circle cx="-1.5" cy="-4" r="1.5" />
                <circle cx="1.5" cy="-4" r="1.5" />
                <circle cx="4" cy="-1.4" r="1.4" />
              </g>
              <g transform="translate(16, 9.8) rotate(14) scale(0.85)">
                <ellipse cx="0" cy="2.5" rx="3.4" ry="2.7" />
                <circle cx="-4" cy="-1.4" r="1.4" />
                <circle cx="-1.5" cy="-4" r="1.5" />
                <circle cx="1.5" cy="-4" r="1.5" />
                <circle cx="4" cy="-1.4" r="1.4" />
              </g>
            </svg>
          </div>
          <h2>Pet not found</h2>
          <p>
            This pet may have already been adopted or the profile link may be out of date.
          </p>
          <div class="empty-actions">
            <button type="button" class="reset-btn" @click="router.push('/adopt')">
              Browse Adoptable Pets
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./Adopt.css"></style>
