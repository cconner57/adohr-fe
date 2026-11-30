import {
  buildCanonicalUrl,
  DEFAULT_OG_IMAGE,
  type IRouteSeoConfig,
  resolveRouteSeoConfig,
  SITE_NAME,
} from '@/constants/seo'

const DEFAULT_R2_BASE = 'https://pub-768b3a497dc648f2895152092bf57934.r2.dev'

const upsertMetaTag = (attrName: 'name' | 'property', attrValue: string, content: string) => {
  if (typeof document === 'undefined') return
  const selector = `meta[${attrName}="${attrValue}"]`
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

const removeMetaTag = (attrName: 'name' | 'property', attrValue: string) => {
  if (typeof document === 'undefined') return
  const el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (el) {
    el.remove()
  }
}

const upsertCanonicalLink = (href: string) => {
  if (typeof document === 'undefined') return
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export const resolvePublicPhotoUrl = (rawUrl?: string | null): string => {
  const trimmed = (rawUrl || '').trim()
  if (!trimmed) return DEFAULT_OG_IMAGE
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }
  const base = ((import.meta.env.VITE_R2_PUBLIC_URL as string | undefined) || DEFAULT_R2_BASE)
    .trim()
    .replace(/\/+$/, '')
  const key = trimmed.replace(/^\/+/, '').replace(/^pets\//, '')
  return `${base}/${key}`
}

export const applySeoMeta = (config: IRouteSeoConfig) => {
  if (typeof document === 'undefined') return

  const canonicalUrl = buildCanonicalUrl(config.canonicalPath)
  const ogImage = config.ogImage || DEFAULT_OG_IMAGE
  const ogType = config.ogType || 'website'

  document.title = config.title
  upsertCanonicalLink(canonicalUrl)
  upsertMetaTag('name', 'description', config.description)
  upsertMetaTag('property', 'og:site_name', SITE_NAME)
  upsertMetaTag('property', 'og:type', ogType)
  upsertMetaTag('property', 'og:title', config.title)
  upsertMetaTag('property', 'og:description', config.description)
  upsertMetaTag('property', 'og:url', canonicalUrl)
  upsertMetaTag('property', 'og:image', ogImage)
  upsertMetaTag('name', 'twitter:card', 'summary_large_image')
  upsertMetaTag('name', 'twitter:title', config.title)
  upsertMetaTag('name', 'twitter:description', config.description)
  upsertMetaTag('name', 'twitter:image', ogImage)

  if (config.robots) {
    upsertMetaTag('name', 'robots', config.robots)
  } else {
    removeMetaTag('name', 'robots')
  }
}

export const applyRouteSeo = (path: string, isNotFound = false) => {
  if (isNotFound) {
    applySeoMeta({
      title: 'Page Not Found | A Dream of Home Rescue',
      description: 'The requested page could not be found on A Dream of Home Rescue.',
      canonicalPath: '/',
      robots: 'noindex, nofollow',
    })
    return
  }

  const resolved = resolveRouteSeoConfig(path)
  if (resolved) {
    applySeoMeta(resolved)
  }
}

export const setStructuredData = (id: string, schema: Record<string, unknown>) => {
  if (typeof document === 'undefined') return
  const selector = `script[type="application/ld+json"][data-seo-ld="${id}"]`
  let script = document.head.querySelector<HTMLScriptElement>(selector)
  if (!script) {
    script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute('data-seo-ld', id)
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(schema)
}

export const removeStructuredData = (id: string) => {
  if (typeof document === 'undefined') return
  const script = document.head.querySelector(
    `script[type="application/ld+json"][data-seo-ld="${id}"]`,
  )
  if (script) {
    script.remove()
  }
}
