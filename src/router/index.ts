import { nextTick } from 'vue'
import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'

import { useMetrics } from '../composables/useMetrics'
import { applyRouteSeo } from '../composables/useSeoMeta'
import Home from '../pages/Home.vue'

const About = () => import('../pages/About.vue')
const Adopt = () => import('../pages/Adopt.vue')
const AdoptPetDetail = () => import('../pages/AdoptPetDetail.vue')
const Donate = () => import('../pages/Donate.vue')
const Foster = () => import('../pages/Foster.vue')
const HappyTails = () => import('../pages/HappyTails.vue')
const PetMedicalProfile = () => import('../pages/PetMedicalProfile.vue')
const MedicalRecordsLookup = () => import('../pages/MedicalRecordsLookup.vue')
const NotFound = () => import('../pages/NotFound.vue')
const News = () => import('../pages/News.vue')
const PetAdoption = () => import('../pages/PetAdoption.vue')
const SurrenderPet = () => import('../pages/SurrenderPet.vue')
const Volunteer = () => import('../pages/Volunteer.vue')
const Wishlist = () => import('../pages/Wishlist.vue')
// const Transparency = () => import('../pages/Transparency.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: Home,
    },
    {
      path: '/about',
      component: About,
    },
    // {
    //   path: '/transparency',
    //   name: 'transparency',
    //   component: Transparency,
    // },
    {
      path: '/medical-records',
      name: 'medical-records',
      component: MedicalRecordsLookup,
    },
    {
      path: '/pets/:slug/medical',
      name: 'pet-medical-profile',
      component: PetMedicalProfile,
    },
    { path: '/adopt', name: 'adopt-list', component: Adopt },
    {
      path: '/adopt/cats',
      name: 'adopt-cats',
      component: Adopt,
      meta: { initialSpecies: 'Cat' },
    },
    {
      path: '/adopt/dogs',
      name: 'adopt-dogs',
      component: Adopt,
      meta: { initialSpecies: 'Dog' },
    },
    {
      path: '/adopt/:id',
      name: 'adopt-pet',
      component: AdoptPetDetail,
      props: true,
    },
    {
      path: '/donate',
      component: Donate,
    },
    {
      path: '/volunteer',
      component: Volunteer,
    },
    {
      path: '/foster',
      component: Foster,
    },
    {
      path: '/surrender',
      component: SurrenderPet,
    },
    {
      path: '/news',
      component: News,
    },
    {
      path: '/happy-tails',
      component: HappyTails,
    },
    {
      path: '/wishlist',
      component: Wishlist,
    },
    {
      path: '/pet-adoption/:id',
      component: PetAdoption,
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFound,
    },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }
    return { top: 0 }
  },
})

interface CustomViewTransitionDocument extends Document {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  startViewTransition: any
}

import { useUIStore } from '../stores/ui'

router.beforeEach(async () => {
  const uiStore = useUIStore()
  uiStore.startLoading()
})

router.beforeResolve((to, from, next) => {
  const doc = document as unknown as CustomViewTransitionDocument

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

  if (
    !doc.startViewTransition ||
    from === START_LOCATION ||
    to.path === from.path ||
    prefersReducedMotion
  ) {
    next()
    return
  }

  let called = false
  const safeNext = (toLocation?: Parameters<typeof next>[0]) => {
    if (!called) {
      called = true
      if (toLocation !== undefined) {
        next(toLocation)
      } else {
        next()
      }
    }
  }

  try {
    const transition = doc.startViewTransition(async () => {
      safeNext()
      await nextTick()
    })

    if (transition && typeof transition.catch === 'function') {
      transition.catch(() => {
        // Suppress AbortError when a transition is superseded
      })
    }
  } catch (err) {
    console.debug('View transition fallback:', err)
    safeNext()
  }
})

router.afterEach((to) => {
  const { submitMetric } = useMetrics()
  const uiStore = useUIStore()

  uiStore.stopLoading()
  applyRouteSeo(to.path, to.name === 'not-found')
  submitMetric('page_view', { path: to.fullPath })
})

router.onError(() => {
  const uiStore = useUIStore()
  uiStore.stopLoading()
})

export default router
