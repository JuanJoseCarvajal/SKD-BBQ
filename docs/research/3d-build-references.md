# 3D build experience: reference study (Phase 7)

Requested by the SKD owner (2026-12-06): study ceragres.ca, madegood.space and varazdin-novogradnja.com for interaction
patterns, flow structure and the line-to-render transition, and adapt the best ideas to the Kitchen Design Studio
while keeping the ArkansDS structure.

See also docs/REFERENCES.md, written from a browser review of the same sites in a parallel session.

**Method and limits.** The sandbox network blocked direct browser access to the three sites (proxy 403), so no
screenshots or scripts were inspected. Findings come from a text extraction of each homepage (2026-12-06). Labels:
**observed** (in the extracted page text), **inferred** (from labels such as "Scroll to rebuild the house"),
**adapted** (what SKD-BBQ does with it).

| Site | Observed | Inferred | Adapted in SKD-BBQ |
|---|---|---|---|
| madegood.space | Numbered "Fig." panels per service, bookended by an "existing house" axonometric and a "finished house" step; a "Scroll to rebuild the house" cue; 01/06-style counters; captions with area, type and duration | The house drawing is rebuilt stage by stage as the page scrolls; line drawing gives way to photography | **Build sequence** of six numbered figures (Fig. 01 Footprint → Fig. 06 Finished). The Studio's 3D view has a stage picker and *Play the build*; on the home page the scroll drives it beside a sticky model. Nodes and lines on a dark blueprint stage, then render, then a wipe to a real photo (madegood's wireframe-to-photo reveal). Lines fade as surfaces and materials appear |
| varazdin-novogradnja.com | Interactive 3D building with a loading message ("preparing your view"), drag-to-rotate and zoom instructions, floor filter, time-of-day control, "illustrative" note; a table of units with a "Show in 3D" action per row; a unit dialog with a plan excerpt | 3D and the data table point at each other | **Camera views** (perspective, top, front), zoom and rotate buttons as an alternative to dragging (WCAG 2.5.7), loading and no-WebGL messages, an "illustrative model" caption, and **Highlight an item**: a list that selects an item in 3D and shows its planning width, run and utilities (and clicking the item in 3D does the same) |
| ceragres.ca | Products organized by category (tiles, countertops, plumbing, installation) with thumbnails; project cards tagged with type, year and city | — | Material categories already drive the model's finished stage (countertop, island finish, color family). Category browsing belongs to the *Materials & Finishes* page (Phase 4) once SKD supplies its approved library |

Not adopted: time-of-day lighting and AR (no product need yet), splat site captures (needs real site data),
smooth-scroll libraries (native scroll plus IntersectionObserver is enough and respects reduced motion).

## How the feature follows the master prompt

- **§10 one configuration drives everything.** `src/domain/scene.ts` turns the same `Configuration` and `Geometry`
  as the 2D plan into boxes, lines, utility runs and dimensions. Tests check that the 3D countertop area equals the
  quantities used by the estimate (corners once), volumes never overlap, and dimension lines measure the entered
  values.
- **§10 views.** Rotate, zoom, top, front, perspective, dimension display, material switching (from the Materials
  step), equipment changes and layout changes all re-render from the configuration.
- **§11–§13 no invented data.** Heights (`PLANNING_HEIGHTS`), appliance shapes, colors (`materialPreview.ts`) and
  utility routes are planning or illustrative values, labeled as such in the view. Utility lines are schematic and
  say that a licensed professional sizes and routes every connection. Runs with a blocking finding are drawn in the
  danger color, as in the 2D plan.
- **ArkansDS.** All controls are DS components (`ToggleButtonGroup`, `Button`, `Tooltip`, `Switch`, `Select`,
  `LinkButton`, `Icon`). The WebGL drawing reads `--ark-` tokens at runtime (lines, grid, background, accent, status
  colors, motion duration), so brand, dark mode and high contrast apply to the model too.
