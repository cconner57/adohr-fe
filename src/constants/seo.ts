export const SITE_ORIGIN = 'https://adohr.org'
export const SITE_NAME = 'A Dream of Home Rescue'
export const SITE_SHORT_NAME = 'ADOHR'
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/images/hero-dog.jpg`
export const SITE_LOGO_IMAGE = `${SITE_ORIGIN}/images/adohr-logo.png`
export const R2_PUBLIC_ORIGIN = 'https://pub-768b3a497dc648f2895152092bf57934.r2.dev'

export interface IPublicPetPhoto {
  url?: string
  photoUrl?: string
  uri?: string
  isPrimary?: boolean
}

export interface IPublicPetPayload {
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
  photos?: Array<string | IPublicPetPhoto>
  photoUrl?: string
  primaryPhoto?: string
}

const isRecord = (val: unknown): val is Record<string, unknown> => {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

const isPetRecord = (val: unknown): val is IPublicPetPayload => {
  return isRecord(val) && (typeof val.name === 'string' || typeof val.id === 'string')
}

export const unwrapPublicPetPayload = (body: unknown): IPublicPetPayload | null => {
  if (!isRecord(body)) return null
  if (isRecord(body.data)) {
    if (isPetRecord(body.data.pet)) return body.data.pet
    if (isPetRecord(body.data)) return body.data
  }
  if (isPetRecord(body.pet)) return body.pet
  if (isPetRecord(body)) return body
  return null
}

export const unwrapPublicPetListPayload = (body: unknown): IPublicPetPayload[] => {
  if (Array.isArray(body)) return body.filter(isPetRecord)
  if (!isRecord(body)) return []
  if (Array.isArray(body.data)) return body.data.filter(isPetRecord)
  if (isRecord(body.data) && Array.isArray(body.data.pets)) {
    return body.data.pets.filter(isPetRecord)
  }
  if (Array.isArray(body.pets)) return body.pets.filter(isPetRecord)
  return []
}

export const resolvePublicPetPhotoUrl = (
  pet: IPublicPetPayload,
  r2Origin = R2_PUBLIC_ORIGIN,
): string => {
  const candidates: string[] = []
  if (Array.isArray(pet.photos)) {
    const primary = pet.photos.find((item) => typeof item === 'object' && item !== null && item.isPrimary)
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
  return `${r2Origin}/${key}`
}

export interface IRouteSeoConfig {
  title: string
  description: string
  canonicalPath: string
  ogType?: 'website' | 'article' | 'profile'
  ogImage?: string
  robots?: string
}

export const STATIC_ROUTE_SEO: Record<string, IRouteSeoConfig> = {
  '/': {
    title: 'A Dream of Home Rescue | Cat & Dog Adoption in Pasadena & Southern California',
    description:
      'Adopt, foster, or volunteer with A Dream of Home Rescue (ADOHR), a 501(c)(3) nonprofit rescuing and rehoming cats, kittens, and dogs across Pasadena and Southern California.',
    canonicalPath: '/',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
  },
  '/about': {
    title: 'About ADOHR — Our Mission, Pasadena Hours & Adoption FAQs | A Dream of Home Rescue',
    description:
      'Learn about A Dream of Home Rescue in Pasadena, CA: our 501(c)(3) mission, PetSmart Pasadena Cat Center hours, weekend adoption events, and adoption FAQs.',
    canonicalPath: '/about',
    ogType: 'website',
    ogImage: `${SITE_ORIGIN}/images/about-mission.jpg`,
  },
  '/adopt': {
    title: 'Adoptable Cats, Kittens & Dogs in Southern California | A Dream of Home Rescue',
    description:
      'Browse adoptable cats, kittens, and dogs available through A Dream of Home Rescue in Pasadena and Southern California. Filter by age, temperament, and weekend events.',
    canonicalPath: '/adopt',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
  },
  '/adopt/cats': {
    title: 'Adoptable Cats & Kittens in Pasadena & LA County | A Dream of Home Rescue',
    description:
      'Meet rescued cats and kittens ready for loving forever homes in Pasadena, Los Angeles, and Southern California through A Dream of Home Rescue.',
    canonicalPath: '/adopt/cats',
    ogType: 'website',
    ogImage: `${SITE_ORIGIN}/images/hero-cat.jpg`,
  },
  '/adopt/dogs': {
    title: 'Adoptable Dogs & Puppies in Southern California | A Dream of Home Rescue',
    description:
      'Discover rescued dogs and puppies looking for adoptive families across Pasadena and Southern California through A Dream of Home Rescue.',
    canonicalPath: '/adopt/dogs',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
  },
  '/foster': {
    title: 'Foster a Cat, Kitten or Dog in Southern California | A Dream of Home Rescue',
    description:
      'Become a foster caregiver with A Dream of Home Rescue. Open a temporary home for rescued cats, kittens, or dogs while we provide food, supplies, and veterinary care.',
    canonicalPath: '/foster',
    ogType: 'website',
    ogImage: `${SITE_ORIGIN}/images/mission-care.jpg`,
  },
  '/volunteer': {
    title: 'Volunteer at Our Pasadena Cat Center & Adoption Events | A Dream of Home Rescue',
    description:
      'Volunteer with A Dream of Home Rescue at our Pasadena PetSmart Cat Center or weekend adoption events to care for homeless cats, kittens, and dogs.',
    canonicalPath: '/volunteer',
    ogType: 'website',
    ogImage: `${SITE_ORIGIN}/images/mission-care.jpg`,
  },
  '/donate': {
    title: 'Donate to Save Rescued Cats & Dogs (501c3 Nonprofit) | A Dream of Home Rescue',
    description:
      'Support A Dream of Home Rescue, a 501(c)(3) nonprofit (EIN 42-3096944). Your tax-deductible donation funds veterinary care, spay/neuter, vaccines, and shelter supplies.',
    canonicalPath: '/donate',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
  },
  '/surrender': {
    title: 'Pet Surrender & Rehoming Assistance | A Dream of Home Rescue',
    description:
      'Request rehoming support or owner-surrender assistance from A Dream of Home Rescue in Southern California. Submit pet details for review by our intake team.',
    canonicalPath: '/surrender',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
  },
  '/happy-tails': {
    title: 'Happy Tails — Rescue Adoption Success Stories | A Dream of Home Rescue',
    description:
      'Read heartwarming Happy Tails adoption stories from families who welcomed rescued cats, kittens, and dogs from A Dream of Home Rescue.',
    canonicalPath: '/happy-tails',
    ogType: 'website',
    ogImage: `${SITE_ORIGIN}/images/happy-tail-luna.jpg`,
  },
  '/wishlist': {
    title: 'Rescue & Foster Supply Wishlist | A Dream of Home Rescue',
    description:
      'Sponsor food, litter, formula, and medical supplies needed for rescued cats, kittens, and dogs in A Dream of Home Rescue foster homes.',
    canonicalPath: '/wishlist',
    ogType: 'website',
    ogImage: `${SITE_ORIGIN}/images/mission-care.jpg`,
  },
  '/news': {
    title: 'Rescue News, Adoption Events & Announcements | A Dream of Home Rescue',
    description:
      'Latest dispatches, weekend adoption event schedules, and rescue milestones from A Dream of Home Rescue in Pasadena and Southern California.',
    canonicalPath: '/news',
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
  },
  // '/transparency': {
  //   title: 'Shelter Transparency & Annual Live-Release Report | A Dream of Home Rescue',
  //   description:
  //     'View A Dream of Home Rescue annual intake, adoption, live-release rate, and Maddie’s Fund shelter transparency data.',
  //   canonicalPath: '/transparency',
  //   ogType: 'website',
  //   ogImage: SITE_LOGO_IMAGE,
  // },
  '/medical-records': {
    title: 'Pet Medical Records Lookup | A Dream of Home Rescue',
    description: 'Access verified adopter medical records and vaccination certificates from A Dream of Home Rescue.',
    canonicalPath: '/medical-records',
    robots: 'noindex, nofollow',
  },
}

export const NOINDEX_ROUTE_PREFIXES = ['/pets/', '/pet-adoption/', '/medical-records']

export const normalizePathname = (rawPath: string): string => {
  const withoutQuery = rawPath.split('?')[0]?.split('#')[0] ?? '/'
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1)
  }
  return withoutQuery || '/'
}

export const buildCanonicalUrl = (path: string): string => {
  const clean = normalizePathname(path)
  return clean === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${clean}`
}

export const resolveRouteSeoConfig = (rawPath: string): IRouteSeoConfig | null => {
  const path = normalizePathname(rawPath)
  const exact = STATIC_ROUTE_SEO[path]
  if (exact) {
    return exact
  }
  if (path.startsWith('/pet-adoption/')) {
    return {
      title: 'Adoption Application | A Dream of Home Rescue',
      description: 'Complete your adoption application with A Dream of Home Rescue.',
      canonicalPath: path,
      robots: 'noindex, nofollow',
    }
  }
  if (path.startsWith('/pets/') && path.endsWith('/medical')) {
    return {
      title: 'Pet Medical Record | A Dream of Home Rescue',
      description: 'Private adopter medical record portal for A Dream of Home Rescue.',
      canonicalPath: path,
      robots: 'noindex, nofollow',
    }
  }
  return null
}

export const escapeHtmlAttr = (value: string): string => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}
