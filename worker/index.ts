import {
  buildCanonicalUrl,
  DEFAULT_OG_IMAGE,
  escapeHtmlAttr,
  type IRouteSeoConfig,
  normalizePathname,
  resolveRouteSeoConfig,
  SITE_NAME,
  SITE_ORIGIN,
} from '../src/constants/seo'

const API_ORIGIN = 'https://api.adoption-os.com'
const R2_PUBLIC_ORIGIN = 'https://pub-768b3a497dc648f2895152092bf57934.r2.dev'
const ADOHR_ORG_ID = '8a036aaf-1e74-4e4d-949e-c017ca566e46'

/* eslint-disable no-unused-vars */
interface IWorkerFetcher {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
}

interface IWorkerEnv {
  ASSETS: IWorkerFetcher
}

interface IRewriterElement {
  setInnerContent: (content: string, options?: { html?: boolean }) => void
  setAttribute: (name: string, value: string) => void
  append: (content: string, options?: { html?: boolean }) => void
}

interface IHtmlRewriter {
  on: (selector: string, handlers: { element: (el: IRewriterElement) => void }) => IHtmlRewriter
  transform: (response: Response) => Response
}
/* eslint-enable no-unused-vars */

declare const HTMLRewriter: {
  new (): IHtmlRewriter
}

interface IPublicPetPayload {
  id?: string
  slug?: string
  name?: string
  species?: string
  sex?: string
  physical?: {
    breed?: string
    ageGroup?: string
    size?: string
  }
  descriptions?: {
    primary?: string | null
    fun?: string | null
    spotlight?: string | null
    behavioral?: string | null
    personal?: string | null
    general?: string | null
    story?: string | null
  }
  photos?: Array<string | { url?: string; photoUrl?: string; uri?: string; isPrimary?: boolean }>
  photoUrl?: string
  primaryPhoto?: string
}

const KNOWN_ASSETS_REGEX =
  /\.(css|js|mjs|json|png|jpg|jpeg|webp|svg|ico|woff2?|ttf|eot|txt|xml|html|pdf|map)$/i

const stripHtml = (input: string): string => {
  return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

const truncateText = (input: string, maxLength: number): string => {
  if (input.length <= maxLength) return input
  return `${input.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`
}

const resolvePetPhotoUrl = (pet: IPublicPetPayload): string => {
  const candidates: string[] = []
  if (Array.isArray(pet.photos)) {
    const primary = pet.photos.find(
      (item) => typeof item === 'object' && item !== null && item.isPrimary,
    )
    if (primary && typeof primary === 'object') {
      const url = primary.url || primary.photoUrl || primary.uri || ''
      if (url.trim()) candidates.push(url.trim())
    }
    for (const item of pet.photos) {
      if (typeof item === 'string' && item.trim()) {
        candidates.push(item.trim())
      } else if (typeof item === 'object' && item !== null) {
        const url = item.url || item.photoUrl || item.uri || ''
        if (url.trim()) candidates.push(url.trim())
      }
    }
  }
  if (pet.photoUrl?.trim()) candidates.push(pet.photoUrl.trim())
  if (pet.primaryPhoto?.trim()) candidates.push(pet.primaryPhoto.trim())

  const raw = candidates[0]
  if (!raw) return DEFAULT_OG_IMAGE
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw
  const key = raw.replace(/^\/+/, '').replace(/^pets\//, '')
  return `${R2_PUBLIC_ORIGIN}/${key}`
}

const buildHeadTagsHtml = (seo: IRouteSeoConfig, extraJsonLd?: string): string => {
  const canonicalUrl = buildCanonicalUrl(seo.canonicalPath)
  const ogImage = seo.ogImage || DEFAULT_OG_IMAGE
  const ogType = seo.ogType || 'website'
  const lines = [
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_NAME)}" />`,
    `<meta property="og:type" content="${escapeHtmlAttr(ogType)}" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`,
  ]
  if (seo.robots) {
    lines.push(`<meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />`)
  }
  if (extraJsonLd) {
    lines.push(`<script type="application/ld+json">${extraJsonLd}</script>`)
  }
  return `\n    ${lines.join('\n    ')}`
}

const escapeHtmlBody = (value: string): string => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const fetchPublicPet = async (idOrSlug: string): Promise<{ pet: IPublicPetPayload | null; notFound: boolean }> => {
  try {
    const endpoint = `${API_ORIGIN}/public/pets/${encodeURIComponent(idOrSlug)}?orgId=${ADOHR_ORG_ID}`
    const resp = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        'X-Org-Id': ADOHR_ORG_ID,
      },
      cf: { cacheTtl: 120, cacheEverything: true },
    } as RequestInit)

    if (resp.status === 404) {
      return { pet: null, notFound: true }
    }
    if (!resp.ok) {
      return { pet: null, notFound: false }
    }

    const body = (await resp.json()) as { data?: { pet?: IPublicPetPayload }; pet?: IPublicPetPayload } & IPublicPetPayload
    const pet = body?.data?.pet ?? body?.pet ?? (body?.name ? body : null)
    return { pet, notFound: false }
  } catch {
    return { pet: null, notFound: false }
  }
}

const fetchAvailablePetLinks = async (speciesFilter?: 'cat' | 'dog'): Promise<string> => {
  try {
    const endpoint = `${API_ORIGIN}/pets?status=available&limit=60&orgId=${ADOHR_ORG_ID}`
    const resp = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
        'X-Org-Id': ADOHR_ORG_ID,
      },
      cf: { cacheTtl: 120, cacheEverything: true },
    } as RequestInit)
    if (!resp.ok) return ''

    const payload = (await resp.json()) as { data?: { pets?: IPublicPetPayload[] }; pets?: IPublicPetPayload[] }
    const pets = payload?.data?.pets ?? payload?.pets ?? []
    const filtered = speciesFilter
      ? pets.filter((p) => (p.species || '').toLowerCase().includes(speciesFilter))
      : pets
    if (filtered.length === 0) return ''

    const items = filtered
      .slice(0, 60)
      .map((p) => {
        const target = (p.slug || p.id || '').trim()
        const name = (p.name || '').trim()
        if (!target || !name) return ''
        const breed = p.physical?.breed ? ` — ${p.physical.breed}` : ''
        return `<li><a href="${escapeHtmlAttr(`${SITE_ORIGIN}/adopt/${encodeURIComponent(target)}`)}">${escapeHtmlBody(`${name}${breed}`)}</a></li>`
      })
      .filter(Boolean)
      .join('')

    if (!items) return ''
    return `<section><h2>Adoptable Pets at A Dream of Home Rescue</h2><ul>${items}</ul></section>`
  } catch {
    return ''
  }
}

const rewriteHtmlResponse = (
  baseResponse: Response,
  seo: IRouteSeoConfig,
  options: {
    status?: number
    extraJsonLd?: string
    extraFallbackHtml?: string
    headers?: Record<string, string>
  } = {},
): Response => {
  const rewriter = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(seo.title)
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', seo.description)
      },
    })
    .on('head', {
      element(el) {
        el.append(buildHeadTagsHtml(seo, options.extraJsonLd), { html: true })
      },
    })

  if (options.extraFallbackHtml) {
    rewriter.on('#seo-crawl-fallback', {
      element(el) {
        el.append(options.extraFallbackHtml || '', { html: true })
      },
    })
  }

  const transformed = rewriter.transform(baseResponse)
  const headers = new Headers(transformed.headers)
  headers.set('Content-Type', 'text/html; charset=utf-8')
  if (options.headers) {
    for (const [key, val] of Object.entries(options.headers)) {
      headers.set(key, val)
    }
  }

  return new Response(transformed.body, {
    status: options.status ?? baseResponse.status,
    statusText: baseResponse.statusText,
    headers,
  })
}

const handlePetDetailPage = async (
  baseHtmlResp: Response,
  pathname: string,
): Promise<Response> => {
  const idOrSlug = decodeURIComponent(pathname.slice('/adopt/'.length))
  const { pet, notFound } = await fetchPublicPet(idOrSlug)

  if (notFound) {
    return rewriteHtmlResponse(
      baseHtmlResp,
      {
        title: 'Pet Not Found | A Dream of Home Rescue',
        description: 'This pet may have already been adopted or the profile link is out of date.',
        canonicalPath: '/adopt',
        robots: 'noindex, nofollow',
      },
      {
        status: 404,
        headers: { 'X-Robots-Tag': 'noindex' },
      },
    )
  }

  if (!pet || !pet.name) {
    return rewriteHtmlResponse(baseHtmlResp, {
      title: 'Adoptable Pet Profile | A Dream of Home Rescue',
      description: 'Meet adoptable cats, kittens, and dogs at A Dream of Home Rescue in Southern California.',
      canonicalPath: pathname,
      ogType: 'profile',
    })
  }

  const slugOrId = (pet.slug || pet.id || idOrSlug).trim()
  const speciesLabel = (pet.species || '').toLowerCase().includes('dog') ? 'Dog' : 'Cat'
  const breedLabel = pet.physical?.breed?.trim() || ''
  const titleDescriptor = breedLabel ? `${breedLabel} ${speciesLabel}` : speciesLabel
  const petTitle = `Adopt ${pet.name} — ${titleDescriptor} | A Dream of Home Rescue`
  const bioRaw = stripHtml(
    pet.descriptions?.primary ||
      pet.descriptions?.fun ||
      pet.descriptions?.spotlight ||
      pet.descriptions?.behavioral ||
      pet.descriptions?.personal ||
      pet.descriptions?.story ||
      pet.descriptions?.general ||
      '',
  )
  const fallbackDesc = `Meet ${pet.name}, an adoptable ${titleDescriptor.toLowerCase()} at A Dream of Home Rescue in Pasadena & Southern California.`
  const petDescription = bioRaw ? truncateText(`${pet.name}: ${bioRaw}`, 158) : fallbackDesc
  const photoUrl = resolvePetPhotoUrl(pet)
  const canonicalPath = `/adopt/${slugOrId}`
  const canonicalUrl = buildCanonicalUrl(canonicalPath)

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Adopt', item: `${SITE_ORIGIN}/adopt` },
          { '@type': 'ListItem', position: 3, name: pet.name, item: canonicalUrl },
        ],
      },
      {
        '@type': 'ProfilePage',
        mainEntity: {
          '@type': 'Thing',
          name: pet.name,
          description: petDescription,
          image: photoUrl,
          url: canonicalUrl,
        },
      },
    ],
  }).replace(/</g, '\\u003c')

  const extraFallbackHtml = `<article><h2>${escapeHtmlBody(pet.name)} — Adoptable ${escapeHtmlBody(titleDescriptor)}</h2><p>${escapeHtmlBody(petDescription)}</p></article>`

  return rewriteHtmlResponse(
    baseHtmlResp,
    {
      title: petTitle,
      description: petDescription,
      canonicalPath,
      ogType: 'profile',
      ogImage: photoUrl,
    },
    { extraJsonLd: jsonLd, extraFallbackHtml },
  )
}

export default {
  async fetch(request: Request, env: IWorkerEnv): Promise<Response> {
    const url = new URL(request.url)

    if (url.hostname === 'www.adohr.org') {
      const target = new URL(`${url.pathname}${url.search}`, SITE_ORIGIN)
      return Response.redirect(target.toString(), 301)
    }

    const pathname = normalizePathname(url.pathname)

    if (pathname === '/sitemap.xml') {
      try {
        const upstream = await fetch(`${API_ORIGIN}/sitemap.xml`, {
          headers: {
            Accept: 'application/xml',
            'X-Forwarded-Host': 'adohr.org',
            'X-Org-Id': ADOHR_ORG_ID,
          },
          cf: { cacheTtl: 3600, cacheEverything: true },
        } as RequestInit)
        if (upstream.ok) {
          const headers = new Headers(upstream.headers)
          headers.set('Content-Type', 'application/xml; charset=utf-8')
          headers.set('Cache-Control', 'public, max-age=3600, s-maxage=3600')
          return new Response(upstream.body, { status: 200, headers })
        }
      } catch {
        return new Response('Sitemap temporarily unavailable', { status: 502 })
      }
      return new Response('Sitemap unavailable', { status: 502 })
    }

    if (pathname.startsWith('/.well-known/') || KNOWN_ASSETS_REGEX.test(pathname)) {
      return env.ASSETS.fetch(request)
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return env.ASSETS.fetch(request)
    }

    const baseHtmlResp = await env.ASSETS.fetch(new Request(new URL('/index.html', url.origin).toString()))
    if (!baseHtmlResp.ok) {
      return env.ASSETS.fetch(request)
    }

    if (pathname.startsWith('/adopt/') && pathname !== '/adopt/cats' && pathname !== '/adopt/dogs') {
      return handlePetDetailPage(baseHtmlResp, pathname)
    }

    const staticSeo = resolveRouteSeoConfig(pathname)
    if (staticSeo) {
      let extraFallbackHtml = ''
      if (pathname === '/adopt' || pathname === '/adopt/cats' || pathname === '/adopt/dogs') {
        let speciesFilter: 'cat' | 'dog' | undefined
        if (pathname === '/adopt/cats') {
          speciesFilter = 'cat'
        } else if (pathname === '/adopt/dogs') {
          speciesFilter = 'dog'
        }
        extraFallbackHtml = await fetchAvailablePetLinks(speciesFilter)
      }
      return rewriteHtmlResponse(baseHtmlResp, staticSeo, { extraFallbackHtml })
    }

    return rewriteHtmlResponse(
      baseHtmlResp,
      {
        title: 'Page Not Found | A Dream of Home Rescue',
        description: 'The requested page could not be found on A Dream of Home Rescue.',
        canonicalPath: '/',
        robots: 'noindex, nofollow',
      },
      {
        status: 404,
        headers: { 'X-Robots-Tag': 'noindex' },
      },
    )
  },
}
