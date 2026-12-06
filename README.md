# SKD-BBQ — Summer Kitchen Design platform

Public website, Kitchen Design Studio (configurator) and customer project portal for Summer Kitchen Design (SKD).
UI is built on **ArkansDS** (brand `skd`): `@arkansds/react` components and `--ark-` tokens only.

> Status: Phase 1 (scaffold + homepage), Phase 2 (Design Studio 2D) and the first Phase 7 increment (3D line-to-render
> build model). See [docs/ROADMAP.md](docs/ROADMAP.md).

## Requirements

- Node 24, npm 11 (`.nvmrc`)
- Access to the private `JuanJoseCarvajal/ArkansDS` repository (Git submodule at `vendor/arkansds`)

## Setup

```bash
git clone --recurse-submodules https://github.com/JuanJoseCarvajal/SKD-BBQ.git
cd SKD-BBQ
npm run ds:setup   # installs ArkansDS in the submodule and builds tokens + component CSS
npm install
npm run dev        # http://localhost:5173
```

Other scripts: `npm run build`, `npm run typecheck`, `npm test`.

## How ArkansDS is consumed

- `vendor/arkansds` is a submodule pinned to an ArkansDS commit. Update it deliberately
  (`git -C vendor/arkansds pull && npm run ds:build`) and commit the new pointer.
- `@arkansds/react` and `@arkansds/tokens` are `file:` dependencies into the submodule (the DS packages are private
  until ArkansDS Phase 08). Vite dedupes React, React Aria and lucide-react so both share one copy.
- The theme is set once on `<html>` with `applyTheme` (`src/app/theme.ts`): brand `skd`, light/dark and contrast
  follow the user's system unless they choose.

## Rules

1. **No parallel components.** If ArkansDS lacks something, compose existing components with app-level layout CSS that
   reads `--ark-` tokens, and log the gap in [docs/DS-REQUESTS.md](docs/DS-REQUESTS.md).
2. **No invented data.** No prices, reviews, testimonials, certifications, partnerships, metrics or appliance specs
   unless SKD has verified them with a source and date. Unverified installation data triggers professional review.
3. **English first, Spanish second.** All copy lives in `src/i18n/en.ts` and `src/i18n/es.ts`; a test keeps them in sync.
4. **WCAG 2.2 AA.** axe runs clean on the homepage (light, dark, mobile); keyboard and screen-reader checks are still manual.

## Structure

```
src/
  app/        App shell, routes (site map), theme
  i18n/       en / es dictionaries and provider
  layout/     Site header and footer (compositions of DS components)
  pages/      Pages; routes not yet built render PlaceholderPage
  domain/     Configuration model, rules, estimate and 3D scene description (pure, tested)
  studio/     Kitchen Design Studio; studio/model is the lazily loaded 3D view (React Three Fiber)
  assets/     SKD logo
docs/         Roadmap and DS requests
vendor/       ArkansDS submodule
```
