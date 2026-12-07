# ArkansDS requests from SKD-BBQ

Gaps found while building SKD on ArkansDS (pinned commit `67aceb8`). Each item states the current local workaround,
which must be removed when the DS ships the capability. Nothing here is a parallel component.

| ID | Request | Needed for | Local workaround now |
|---|---|---|---|
| DSR-01 | Layout tokens: container max width, page gutter, section spacing (space scale stops at `space.6` = 32px) | Every page | `--skd-container-max`, `--skd-gutter`, `--skd-section-y` in `src/app/global.css`, derived from `--ark-space-*` |
| DSR-02 | Layout primitives (Stack, Grid/Cluster, Container) | Every page | CSS Modules with `--ark-` tokens |
| DSR-03 | Marketing display type role larger than `typography.display` (32px) | Home hero, landing pages | `clamp()` scaled from `--ark-typography-display-font-size` in `HomePage.module.css` |
| DSR-04 | ✅ Shipped: `LinkButton` | Every CTA that navigates | Used for all navigating CTAs |
| DSR-05 | Site header / navigation pattern with mobile menu (Disclosure, Menu or Dialog) | Header on < 1280px | Nav row scrolls horizontally below the logo |
| DSR-06 | Heading / Text components (or text-style utilities) for app pages | All headings and body copy | CSS reading `--ark-typography-*` tokens |
| DSR-07 | Media components: Image/Media card with aspect ratio, caption, placeholder | Projects, materials, appliances | Dashed placeholder box in `HomePage.module.css` |
| DSR-08 | Logo/image link (Link wrapping media, focus ring) | Header logo | Plain `<a>` with token focus outline |
| DSR-09 | Per-brand CSS export (`@arkansds/tokens/themes/skd.css`) | Bundle size: `themes.css` ships all brands (~200 kB raw, ~10 kB gzip) | Import `themes.css` |
| DSR-10 | Outlined SKD logo SVG (text converted to paths) | Header, favicon | Logo uses Mundial text; local copy adds `Inter, Arial, sans-serif` fallback |
| DSR-11 | ✅ Shipped: `Stepper` | Kitchen Design Studio (Phase 2), booking flow | — |
| DSR-12 | ✅ `Select`, `NumberField` (units) shipped; Slider still open | Dimensions, options (Phase 2–3) | — |
| DSR-13 | ✅ Shipped: `TileGroup`, `ToggleButtonGroup` | Layout, appliance and material pickers | — |
| DSR-14 | ✅ Shipped: `Dialog` (with Sheet), `Popover`, `Tooltip` | Configurator mobile, confirmations | — |
| DSR-15 | Tabs, Badge/Tag still open (`InlineAlert`, `Toast` shipped) | Validation states (valid / warning / blocking / pending review), autosave | Info box built from `--ark-color-*-info` tokens |
| DSR-16 | Date and time picker | Book a Visit (Phase 3) | — |
| DSR-17 | Data table / description list | Itemized estimate, bill of materials | Native `<table>` styled with tokens in `Studio.module.css` |
| DSR-18 | Visible label option on `ToggleButtonGroup` | Units and color family in the studio | `<p aria-hidden>` label above the group |
| DSR-19 | Responsive `Stepper` (compact "Step 3 of 6" on narrow screens) | Studio on mobile | Stepper wraps onto two lines |
| DSR-20 | Chip / quick-filter link style | Hero quick start ("What are you planning?") | `Link` standalone in a wrapping list |
| DSR-21 | Sticky action bar pattern (mobile bottom bar with summary and primary action) | Studio compact estimate | Local CSS (`.estimateBar`) |
| DSR-24 | ✅ Shipped in ArkansDS e952e1c: `Image` (@arkansds/react/image). Image / Figure component (aspect ratio, `srcset`, caption slot, loading placeholder) | Real project photos on home and future Projects page | Hero and gallery use `Image`; the process crossfade keeps a decorative native img |
| DSR-23 | ✅ Shipped in ArkansDS 626693c: `sideEffects`, lazy Toast queue, per-component subpaths | Home entry chunk went from 196.4 KB to 127.7 KB gzip (−35%) with the studio lazy-loaded | — |
| DSR-22 | Drafting-grid / blueprint surface and motion tokens for scroll-linked reveals | Home build sequence, hero figure | Local CSS gradients from `--ark-color-border-default`; motion uses `--ark-motion-*` |
| DSR-25 | Icon-only Button (icon prop with required label) | 3D camera buttons (zoom, rotate, reset) | `Button` with an `Icon` child and `aria-label`, wrapped in `Tooltip` |
| DSR-26 | Viewport / media frame pattern for canvases (aspect ratio, overlay labels, figure badge) | 3D model, future photo viewers | `ModelView.module.css` with `--ark-` tokens |
| DSR-27 | Visualization tokens: line, grid, dimension and utility colors for drawings (today mapped onto text/border/status roles) | 2D plan and 3D model | `useThemeTokens.ts` reads `text.primary`, `border.default`, `text.warning/info/success` |
| DSR-28 | Slider (still open from DSR-12) for a scrubbed build sequence | 3D build sequence | `ToggleButtonGroup` of six stages |
| DSR-29 | Hotspot / marker button (round, over media, pressed state, 24px+ target) | Item nodes on the 3D model | Native `<button>` styled with `--ark-` tokens in `ModelView.module.css` |
| DSR-30 | Callout / annotation pattern (leader line + card anchored to a point) | Item details on the 3D model | Local CSS card on `bg.overlay` with a leader line |
| DSR-31 | Scoped theme helper (`applyTheme` on a subtree with a fixed color scheme) | Dark blueprint stage inside light pages | `useThemeTokens` copies `<html>` theme attributes onto the stage with `data-color-scheme="dark"` |
| DSR-32 | Full-bleed media background (cover image behind content, with a token scrim for text contrast) | Home hero and closing over real SKD photos | `<img>` with `object-fit: cover` and a `color-mix` scrim from `--ark-color-bg-canvas`, section forced to the dark scheme with `useThemeTokens` |
| DSR-33 | Scroll-linked progress / stepper for full-screen stories (segmented bar, continuous fill) | "From line to kitchen" pinned story | Decorative segments filled from a CSS variable; navigation through `Button` prev/next |
| DSR-34 | Toggletip (info icon that opens a short note on press) and dismissible InlineAlert | Site-wide info rule: helper text behind an info icon, first-visit notes | `InfoTip` composes `Popover` + icon-only `Button`; `FirstVisitNote` puts a "Got it" `Button` inside `InlineAlert` and remembers it in localStorage (`src/layout/InfoTip.tsx`) |
| DSR-35 | File upload (photos of the space) | Book a Visit: optional site photos (spec §08) | Not offered yet; the consultant takes photos on site |

Home uses `LinkButton` and `Link` only (Card dropped in the minimal redesign). Available for Phase 2: `Stepper`, `TileGroup`, The 3D view adds `ToggleButtonGroup`, `Tooltip`, `Switch`, `Button`, `Icon`.
`ToggleButtonGroup`, `NumberField`, `Select`, `RadioGroup`, `Switch`, `TextArea`, `InlineAlert`, `Dialog`/Sheet,
`Popover`, `Tooltip`, `Menu`, `Toast`.
