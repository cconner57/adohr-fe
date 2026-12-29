<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'

import ImagePlaceholder from '@/components/common/ui/ImagePlaceholder.vue'
import { useHappyTailsStore } from '@/stores/happyTails'

const happyTailsStore = useHappyTailsStore()
const { sortedItems } = storeToRefs(happyTailsStore)

const failedImages = ref<Set<string | number>>(new Set())

function onImageError(id: string | number) {
  failedImages.value.add(id)
}

const stories = computed(() => {
  const featured = sortedItems.value.filter((s) => s.isFeatured)
  if (featured.length >= 3) {
    return featured.slice(0, 3)
  }
  return sortedItems.value.slice(0, 3)
})
</script>

<template>
  <div v-if="stories.length > 0" class="success-stories">
    <header class="stories-header">
      <div class="header-left">
        <p class="eyebrow">Happy Tails</p>
        <h2>Success <span class="display-accent">stories</span></h2>
      </div>
      <RouterLink to="/happy-tails" class="view-all-link"> View all alumni stories → </RouterLink>
    </header>

    <div class="stories-list">
      <article v-for="story in stories" :key="story.id" class="story-card">
        <div class="story-image-wrap">
          <img
            v-if="story.photoUrl && !failedImages.has(story.id)"
            :src="story.photoUrl"
            :alt="`${story.petName} with ${story.adoptersName}`"
            class="story-img"
            loading="lazy"
            @error="onImageError(story.id)"
          />
          <ImagePlaceholder v-else icon="paw" />
        </div>
        <div class="story-content">
          <h3>{{ story.petName }}</h3>
          <p class="quote">"{{ story.testimonial || story.story }}"</p>
          <p class="family">— {{ story.adoptersName }}</p>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped lang="css">
.success-stories {
  display: flex;
  flex-direction: column;
  gap: clamp(1.5rem, 3vw, 2.5rem);
  width: 100%;
}

.stories-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  flex-wrap: wrap;

  .header-left {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .eyebrow {
    font-family: ui-monospace, 'SF Mono', monospace;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--color-warning);
    letter-spacing: 0.1em;
  }

  h2 {
    font-size: var(--font-size-h2);
    color: var(--text-inverse);

    .display-accent {
      color: var(--color-warning);
    }
  }

  .view-all-link {
    font-weight: 700;
    font-size: 0.95rem;
    color: var(--color-warning);
    text-decoration: none;
    padding-bottom: 4px;
    border-bottom: 2px solid transparent;
    transition: all 0.2s ease;

    &:hover {
      border-bottom-color: var(--color-warning);
      transform: translateX(2px);
    }
  }
}

.stories-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: clamp(1.25rem, 2.5vw, 2rem);
  width: 100%;

  @media (width <= 900px) {
    grid-template-columns: 1fr;
  }

  .story-card {
    background: var(--text-inverse);
    border-radius: var(--radius-lg);
    border: 1.5px solid var(--line-ink, oklch(from var(--text-primary) l c h / 14%));
    box-shadow: var(--shadow-sm);
    overflow: hidden;
    display: flex;
    flex-direction: column;
    transition:
      transform 0.2s ease,
      box-shadow 0.2s ease;

    &:hover,
    &:focus-within {
      transform: translateY(-4px);
      box-shadow: var(--shadow-md);
    }
  }
}

@supports (rotate: random(-1deg, 1deg)) {
  @media (prefers-reduced-motion: no-preference) and (width >= 901px) {
    .stories-list .story-card {
      rotate: random(-1.25deg, 1.25deg);
      transition:
        transform 0.2s ease,
        rotate 0.2s ease,
        box-shadow 0.2s ease;

      &:hover,
      &:focus-within {
        rotate: 0deg;
      }
    }
  }
}

.story-image-wrap {
  width: 100%;
  height: 220px;
  overflow: hidden;
  border-bottom: 1px solid var(--line-ink, oklch(from var(--text-primary) l c h / 14%));

  .story-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  &:hover .story-img {
    transform: scale(1.04);
  }
}

.story-content {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  flex: 1;

  h3 {
    font-size: 1.35rem;
    font-weight: 800;
    margin-bottom: 0.75rem;
    color: var(--text-primary);
  }

  .quote {
    font-size: 0.95rem;
    line-height: 1.6;
    color: var(--text-secondary);
    font-style: italic;
    margin-bottom: 1.25rem;
    flex: 1;
  }

  .family {
    font-size: 0.85rem;
    font-weight: 700;
    color: var(--color-secondary);
    margin-top: auto;
  }
}
</style>
