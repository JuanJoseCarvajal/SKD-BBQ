import type { Dictionary } from '../i18n/en.ts';

/** Public site map (spec §07). `phase` = roadmap phase that delivers the page (docs/ROADMAP.md). */
export interface RouteDef { path: string; label: (t: Dictionary) => string; phase: number }

export const ROUTES = {
  designer: { path: '/design', label: (t) => t.nav.designer, phase: 2 },
  projects: { path: '/projects', label: (t) => t.nav.projects, phase: 4 },
  layouts: { path: '/layouts', label: (t) => t.nav.layouts, phase: 4 },
  materials: { path: '/materials', label: (t) => t.nav.materials, phase: 4 },
  appliances: { path: '/appliances', label: (t) => t.nav.appliances, phase: 4 },
  howItWorks: { path: '/how-it-works', label: (t) => t.nav.howItWorks, phase: 4 },
  about: { path: '/about', label: (t) => t.nav.about, phase: 4 },
  serviceAreas: { path: '/service-areas', label: (t) => t.nav.serviceAreas, phase: 4 },
  faq: { path: '/faq', label: (t) => t.nav.faq, phase: 4 },
  book: { path: '/book', label: (t) => t.nav.book, phase: 3 },
  myProject: { path: '/my-project', label: (t) => t.nav.myProject, phase: 6 },
} satisfies Record<string, RouteDef>;

export const INSTAGRAM_URL = 'https://www.instagram.com/skdbbq/';
