# ArkansDS requests from SKD-BBQ

Gaps found while building SKD on ArkansDS (pinned commit `b4c995f`). Each item states the current local workaround,
which must be removed when the DS ships the capability. Nothing here is a parallel component.

| ID | Request | Needed for | Local workaround now |
|---|---|---|---|
| DSR-01 | Layout tokens: container max width, page gutter, section spacing (space scale stops at `space.6` = 32px) | Every page | `--skd-container-max`, `--skd-gutter`, `--skd-section-y` in `src/app/global.css`, derived from `--ark-space-*` |
| DSR-02 | Layout primitives (Stack, Grid/Cluster, Container) | Every page | CSS Modules with `--ark-` tokens |
| DSR-03 | Marketing display type role larger than `typography.display` (32px) | Home hero, landing pages | `clamp()` scaled from `--ark-typography-display-font-size` in `HomePage.module.css` |
| DSR-04 | Button rendered as a link (`href`) or a `LinkButton` | Every CTA that navigates ("Design My Kitchen", "Book a Site Visit") | `Button` + `navigate()`; semantically a button, should be a link |
| DSR-05 | Site header / navigation pattern with mobile menu (Disclosure, Menu or Dialog) | Header on < 1280px | Nav row scrolls horizontally below the logo |
| DSR-06 | Heading / Text components (or text-style utilities) for app pages | All headings and body copy | CSS reading `--ark-typography-*` tokens |
| DSR-07 | Media components: Image/Media card with aspect ratio, caption, placeholder | Projects, materials, appliances | Dashed placeholder box in `HomePage.module.css` |
| DSR-08 | Logo/image link (Link wrapping media, focus ring) | Header logo | Plain `<a>` with token focus outline |
| DSR-09 | Per-brand CSS export (`@arkansds/tokens/themes/skd.css`) | Bundle size: `themes.css` ships all brands (~200 kB raw, ~10 kB gzip) | Import `themes.css` |
| DSR-10 | Outlined SKD logo SVG (text converted to paths) | Header, favicon | Logo uses Mundial text; local copy adds `Inter, Arial, sans-serif` fallback |
| DSR-11 | Stepper / progress steps | Kitchen Design Studio (Phase 2), booking flow | — (blocking Phase 2 UX) |
| DSR-12 | Select, NumberField with units, Slider | Dimensions, options (Phase 2–3) | — |
| DSR-13 | Selectable tiles (single and multi-select cards, ToggleButtonGroup) | Layout, appliance and material pickers | — |
| DSR-14 | Dialog, bottom Sheet (mobile option sheets), Popover, Tooltip | Configurator mobile, confirmations | — |
| DSR-15 | Tabs, Badge/Tag, Alert/Banner, Toast | Validation states (valid / warning / blocking / pending review), autosave | Info box built from `--ark-color-*-info` tokens |
| DSR-16 | Date and time picker | Book a Visit (Phase 3) | — |
| DSR-17 | Data table / description list | Itemized estimate, bill of materials | — |

Already available and used: `Button`, `Link`, `Card`, `Icon`. `RadioGroup`, `Switch` exist locally in ArkansDS but are
not committed at the pinned commit yet.
