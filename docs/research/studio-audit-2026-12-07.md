# Kitchen Design Studio audit (2026-12-07)

Checked: 6 steps × desktop 1440×900 light, desktop dark, mobile 390×844; axe (WCAG 2.0/2.1/2.2 A–AA).

| # | Finding (before) | Evidence | Fix |
|---|---|---|---|
| 1 | The 3D view opened on stage 06 with the real project photo covering the visitor's own model | First screen of `/design?view=3d` showed a photo of a different kitchen | Opens on the 3D render; the photo is one tap away ("Real project") |
| 2 | 3D build stage did not follow the wizard | Stage stayed on "Finished" while choosing a layout | Step → stage: Layout/Dimensions → footprint, Cooking/Features → equipment, Materials/Review → finished |
| 3 | Page 1.6–2.2× the screen height on desktop; the step and its Next button scrolled away from the model | `scrollHeight` 1636–2162 px at 900 px | Full-screen frame like the home story; only the step column scrolls; bottom bar always visible |
| 4 | Mobile: ~1,000 px of 3D controls before the first form field; page 2.9–4.3k px | Full-page captures | Model 50svh; stage row and zoom buttons hidden (the step drives the stage; pinch zooms); title made smaller |
| 5 | Mobile fixed bar wrapped onto two rows and duplicated Next | Capture | One row: View estimate, ←, Next |
| 6 | Accessibility | axe | 0 violations before and after, all steps, light and dark |

Not changed (still open): the Stepper and estimate share the bottom row and wrap to two lines on the last two steps at 1440 px;
the planning disclaimer stays visible under the model (required by the content rules).
