# SKD platform roadmap

Source: SKD master prompt (sections 01–14 received; the message was cut inside §14, so §14's end and anything after it
are missing and must be supplied before Phase 5). Experience statement: *Imagine it. Design it. Build it. Enjoy it.*

Evidence labels used below: **verified** (checked against a source), **hypothesis** (to validate), **decision needed**
(SKD owner). Nothing in the product may show prices, reviews, testimonials, certifications, partnerships, metrics or
technical specs that are not verified, with source and date.

## Phase 0 — Discovery (runs in parallel with Phase 1)

Deliverables (docs, not code):
- AS-IS audit of skdbbq.com and Instagram (§04): brand, photography, IA, conversion paths, mobile, CTAs, contact,
  portfolio, SEO/local search, performance, accessibility, trust signals.
- Competitive matrix: 5 direct/adjacent competitors, 5 configurator references, 2 construction-management references,
  separating verified findings, hypotheses and recommendations.
- Personas and JTBD for the 9 roles in §06; role-based permission matrix (customers see only their own projects).
- Data inventory SKD must provide: real completed projects (photos with usage rights), service areas, approved price
  lists with effective dates, approved materials and suppliers, appliance list (initial reference: DCS Series 7/9).

Exit: owner approves personas, permission matrix, service-area wording and the data inventory.

## Phase 1 — Platform scaffold and homepage ✅ (this PR)

- Vite + React 19 + TypeScript, React Router; ArkansDS as pinned submodule; brand `skd`, light/dark, system contrast.
- Full public site map routed (§07); unbuilt pages are honest placeholders naming their phase.
- Homepage: hero with primary CTA *Design My Kitchen*, secondary *Book a Site Visit*, returning *My Project*; three
  lifecycle stages; six starting layouts; three configuration families (no prices); projects block that links to
  Instagram until verified case studies exist; safety/professional-review statement.
- EN primary, ES secondary; i18n parity test; axe clean (light, dark, mobile).

Pending in Phase 1: real photography (DSR-07), outlined logo (DSR-10), mobile menu (DSR-05).

## Phase 2 — Kitchen Design Studio MVP (2D)  ← in review

Goal: the configurator works before any account or site visit (§05, §09).
- **Parametric configuration model** (single source of state, §10): layout, runs with dimensions (imperial, metric
  optional), modules (grill, side burner, griddle, refrigeration, sink, storage, access doors), materials, family.
  Same state drives the 2D plan, selections, quantities, BOM and estimate.
- **2D plan** (SVG): top view, dimension lines, module placement, collision display.
- **Steps**: layout → dimensions → cooking → refrigeration/water/storage → materials → review → save / request proposal
  / book visit. Desktop: step nav, central canvas, contextual panel, persistent estimate. Mobile: preview, option
  sheets, compact estimate, next-step action.
- **Undo/redo/reset, autosave (localStorage), save and resume, share link (state in URL), compare alternatives.**
  Going back never loses selections.
- **Rules engine v1** (§13), deterministic and unit-tested: run length vs module widths, collisions, corner conditions,
  door swing, landing/prep space, fuel type consistency. Results classed as valid / recommended improvement / warning /
  blocking / pending professional validation. Any rule that depends on unverified manufacturer data returns *pending
  professional validation*. No generative AI in safety decisions.
- **Estimate v0**: itemized lines; any item without an approved, dated price shows "Price confirmed at site assessment",
  never a number. No configuration is shown as construction-ready.
- Catalog schema manufacturer-independent (§11) with DCS as first brand; entries hold source + effective date; missing
  fields stay empty and trigger review.

DS dependencies: DSR-11 Stepper, DSR-12 Select/NumberField, DSR-13 Selectable tiles, DSR-14 Sheet/Dialog, DSR-15 Alert/Badge.
Exit: a homeowner configures all six layouts on mobile and desktop, saves, shares and reopens; rules engine test suite green.

## Phase 3 — Book a Visit, backend and site assessment

- Booking flow (§08): property, space type, ZIP + coverage check, approximate dimensions, optional photos, budget range,
  expectations, utilities with "Not sure", date/time, contact. Linked to a saved configuration.
- Backend and database (decision needed: hosting, auth provider, DB, file storage, calendar/CRM integration).
- Accounts created only when saving to the cloud or booking, never before value is shown.
- Mobile-first internal site assessment workspace for consultants: verified measurements, access, structures, utilities,
  ventilation, environment, photos, restrictions, professional review flags; attached to the customer's configurations.
- Admin for catalog, materials and price lists with versioning and effective dates.

## Phase 4 — Content pages and SEO

Our Projects (case studies linked to configurations), Kitchen Layouts, Materials & Finishes (§12), Premium Appliances,
How It Works, About SKD, Service Areas (only verified coverage), FAQ. Structured data, local SEO, performance budget.
All content and photography supplied/verified by SKD.

## Phase 5 — Quotation engine and proposals

Versioned quotation (§14): structure, cabinetry, countertop area without corner double-counting, materials,
appliances, accessories, fabrication, labor, installation, utilities, delivery, permits, taxes, allowances, commercial
rules. States: preliminary estimate → technically validated estimate → formal proposal → approved contract → change
order. Needs the rest of §14 and SKD's pricing rules.

## Phase 6 — My Project portal

Construction planning, milestones, progress photos, approvals, change orders, documents, payments, final delivery,
warranties and maintenance. Role-based access per the Phase 0 matrix.

## Phase 7 — 3D visualization  ← started (this PR: line-to-render build model)

Reference patterns: docs/REFERENCES.md (observed in a browser) and docs/research/3d-build-references.md.
The SVG axonometric (`IsoView`) stays as the home hero drawing and the no-WebGL fallback.

Done in this increment:
- `buildScene` (src/domain/scene.ts): deterministic 3D scene from the same configuration as the 2D plan; unit tests
  tie it to quantities and dimensions.
- React Three Fiber view, lazy loaded (three.js stays out of the main bundle): perspective / top / front, drag,
  zoom and rotate (with button alternatives), dimensions, item highlight, material categories and color family.
- Build sequence in six figures: footprint → structure → utilities (schematic) → equipment (with door swings) →
  surfaces → finished. Studio: stage picker and *Play the build*. Home: scroll-driven WebGL story beside a sticky model.
- Theme-aware: the drawing reads ArkansDS tokens; respects reduced motion.
- Nodes and lines (owner request 2026-12-06): a dark blueprint stage (brand tokens in the dark scheme) with glowing,
  pulsing nodes at every vertex, item and utility source; lines that draw themselves on; particles flowing along
  utility lines; a scan plane while the structure rises; item hotspots (keyboard buttons) with a callout card.
- Finished render with image-based lighting; then render → image: a wipe reveal to a real SKD project photo
  (only with verified rights) or a labeled conceptual image (`src/domain/renderImages.ts`, empty until SKD supplies).
- Home: the WebGL build story (owner's choice, 2026-12-06) with a slow turntable while on screen.

Still open:
- Licensed manufacturer 3D assets (DCS) mapped to catalog entries; verified heights, cutouts and clearances.
- Real material textures from SKD's approved library (§12); AI lifestyle images labeled *conceptual*.
- Equipment replacement directly in 3D (drag to move between runs) and comparison of alternatives side by side.
- Manual screen reader and touch testing of the 3D view; performance budget on low-end phones.

## Open decisions for SKD

1. Confirmed service areas (Florida is a hypothesis).
2. Source and usage rights for project photography; outlined logo; Mundial license or keep Inter.
3. Price lists: who approves, effective dates, whether families may show "from" prices.
4. Backend stack and integrations (Phase 3).
5. Missing master prompt text after §14.
