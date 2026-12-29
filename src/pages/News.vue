<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onMounted, onUnmounted, ref, watch } from 'vue'

import Footer from '@/components/common/footer/Footer.vue'
import ImagePlaceholder from '@/components/common/ui/ImagePlaceholder.vue'
import { removeStructuredData, setStructuredData } from '@/composables/useSeoMeta'
import { SITE_NAME, SITE_ORIGIN } from '@/constants/seo'
import { useNewsStore } from '@/stores/news'
import { formatDate } from '@/utils/date'

const newsStore = useNewsStore()
const { sortedItems, isLoading, error } = storeToRefs(newsStore)
const failedImages = ref<Set<string | number>>(new Set())

watch(
  sortedItems,
  (items) => {
    if (!items || items.length === 0) {
      removeStructuredData('news-articles')
      return
    }
    setStructuredData('news-articles', {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      itemListElement: items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'NewsArticle',
          headline: item.title,
          description: item.excerpt || item.body,
          datePublished: item.publishedAt,
          image: item.imageUrl || undefined,
          publisher: {
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_ORIGIN,
          },
        },
      })),
    })
  },
  { immediate: true },
)

onMounted(() => {
  newsStore.fetchNews()
})

onUnmounted(() => {
  removeStructuredData('news-articles')
})
</script>

<template>
  <div class="news-page">
    <section class="hero">
      <div class="content-wrapper">
        <p class="eyebrow">Dispatches from the rescue</p>
        <h1>ADOHR News</h1>
        <p>Updates from rescue operations, events, and community milestones</p>
      </div>
    </section>

    <section class="news-list" aria-live="polite">
      <div class="content-wrapper">
        <div v-if="isLoading" class="skeleton-list">
          <div v-for="i in 3" :key="i" class="news-card skeleton">
            <div class="skeleton-img"></div>
            <div class="news-card__content">
              <div class="skeleton-meta"></div>
              <div class="skeleton-title"></div>
              <div class="skeleton-excerpt"></div>
              <div class="skeleton-body"></div>
            </div>
          </div>
        </div>
        <p v-else-if="error" class="status error">{{ error }}</p>
        <div v-else-if="sortedItems.length === 0" class="empty-state">
          <div class="empty-icon" aria-hidden="true">🐾</div>
          <h2>Paws &amp; Relax, No News Just Yet</h2>
          <p>
            Our rescue crew is currently busy giving head scratches, belly rubs, and helping pets find their forever homes. Check back soon for upcoming events, rescue stories, and announcements!
          </p>
          <div class="empty-actions">
            <RouterLink to="/adopt" class="empty-btn primary">
              Meet Adoptable Pets
            </RouterLink>
            <a
              href="https://www.instagram.com/adohrpets"
              target="_blank"
              rel="noopener noreferrer"
              class="empty-btn secondary"
            >
              Follow on Instagram
            </a>
          </div>
        </div>
        <template v-else>
          <article v-for="item in sortedItems" :key="item.id" class="news-card">
            <img
              v-if="item.imageUrl && !failedImages.has(item.id)"
              :src="item.imageUrl"
              :alt="item.title"
              loading="lazy"
              @error="failedImages.add(item.id)"
            />
            <ImagePlaceholder
              v-else-if="item.imageUrl"
              icon="photo"
            />
            <div class="news-card__content">
              <p class="meta">{{ item.category }} · {{ formatDate(item.publishedAt) }}</p>
              <h2>{{ item.title }}</h2>
              <p class="excerpt">{{ item.excerpt }}</p>
              <p>{{ item.body }}</p>
            </div>
          </article>
        </template>
      </div>
    </section>

    <Footer />
  </div>
</template>

<style scoped lang="css">
.news-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--text-inverse);

  .content-wrapper {
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 var(--layout-padding-side);
    box-sizing: border-box;
  }

  .hero {
    padding: 160px 0 60px;
    background-color: var(--color-primary);
    color: var(--text-inverse);

    .eyebrow {
      font-family: ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--color-warning);
      margin-bottom: 12px;
    }

    h1 {
      font-size: clamp(2.2rem, 5vw, 3.6rem);
      font-weight: 800;
      letter-spacing: -0.025em;
      margin-bottom: 0.5rem;
    }

    p:not(.eyebrow) {
      font-size: 1.1rem;
      max-width: 680px;
      line-height: 1.6;
      color: oklch(from var(--text-inverse) l c h / 88%);
    }
  }

  .news-list {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 50px 0 80px;

    .content-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
  }

  .status {
    color: var(--text-secondary);
    font-size: 1rem;
    margin-bottom: 1rem;

    &.error {
      color: var(--color-danger);
    }
  }

  .news-card {
    display: grid;
    grid-template-columns: 280px 1fr;
    gap: 1.5rem;
    background: var(--text-inverse);
    border-radius: var(--radius-lg);
    border: 1px solid var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
    overflow: hidden;
    margin-bottom: 1.25rem;
    box-shadow: var(--shadow-md);
    padding: 1.25rem;

    img {
      width: 100%;
      height: 100%;
      min-height: 220px;
      object-fit: cover;
      border-radius: var(--radius-arch, 999px 999px var(--radius-lg) var(--radius-lg));
    }

    .news-card__content {
      padding: 0.25rem 0;
      color: var(--text-primary);

      .meta {
        font-family: ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace;
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: var(--color-secondary);
        font-weight: 600;
      }

      h2 {
        margin: 0.4rem 0 0.6rem;
        font-size: 1.45rem;
        font-weight: 800;
        letter-spacing: -0.015em;
      }

      .excerpt {
        font-weight: 700;
        padding-bottom: 0.6rem;
        margin-bottom: 0.6rem;
        border-bottom: 1px solid var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      p {
        line-height: 1.6;
        color: var(--text-secondary);
      }
    }

    &.skeleton {
      .skeleton-img {
        width: 100%;
        height: 100%;
        min-height: 200px;
        background: var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
        animation: pulse 1.5s infinite;
      }

      .skeleton-meta {
        height: 12px;
        width: 30%;
        background: var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
        margin-bottom: 0.4rem;
        animation: pulse 1.5s infinite;
      }

      .skeleton-title {
        height: 24px;
        width: 80%;
        background: var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
        margin: 0.4rem 0 0.6rem;
        animation: pulse 1.5s infinite;
      }

      .skeleton-excerpt {
        height: 16px;
        width: 100%;
        background: var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
        margin-bottom: 0.6rem;
        animation: pulse 1.5s infinite;
      }

      .skeleton-body {
        height: 48px;
        width: 100%;
        background: var(--line-ink, oklch(from var(--text-primary) l c h / 16%));
        animation: pulse 1.5s infinite;
      }
    }
  }

  @keyframes pulse {
    0% {
      opacity: 0.6;
    }

    50% {
      opacity: 0.3;
    }

    100% {
      opacity: 0.6;
    }
  }

  @media (width <= 768px) {
    .hero {
      padding: 130px 0 36px;
    }

    .news-card {
      grid-template-columns: 1fr;

      img {
        min-height: 180px;
        max-height: 240px;
      }
    }
  }

  /* ── Empty State ────────────────────────────────────────── */
  .empty-state {
    text-align: center;
    padding: clamp(3rem, 6vw, 5rem) 1.5rem;
    max-width: 580px;
    margin: 0 auto;

    .empty-icon {
      font-size: 3.5rem;
      margin-bottom: 1rem;
      animation: floatPaw 3s ease-in-out infinite;
    }

    h2 {
      font-size: clamp(1.5rem, 3vw, 2rem);
      font-weight: 800;
      color: var(--text-primary);
      margin-bottom: 0.75rem;
      letter-spacing: -0.015em;
    }

    p {
      color: var(--text-secondary);
      font-size: 1.05rem;
      line-height: 1.6;
      margin-bottom: 2rem;
    }

    .empty-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 1rem;
    }

    .empty-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.85rem 1.75rem;
      border-radius: var(--radius-full, 99px);
      font-weight: 700;
      font-size: 0.95rem;
      text-decoration: none;
      transition: transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;

      &.primary {
        background-color: var(--color-primary);
        color: var(--text-inverse);

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 14px rgb(0 0 0 / 12%);
        }
      }

      &.secondary {
        background-color: transparent;
        color: var(--text-primary);
        border: 1.5px solid var(--line-ink, oklch(from var(--text-primary) l c h / 20%));

        &:hover {
          border-color: var(--text-primary);
          transform: translateY(-2px);
        }
      }
    }
  }

  @keyframes floatPaw {
    0%, 100% {
      transform: translateY(0);
    }

    50% {
      transform: translateY(-8px);
    }
  }
}
</style>
