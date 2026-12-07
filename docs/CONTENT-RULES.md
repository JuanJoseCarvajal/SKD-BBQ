# Content rules (site-wide)

Status: proposed by the product thread on 2026-12-07 at the owner's request ("make it really minimalistic … create a rule that applies to the complete web"). Applies to every SKD-BBQ page. ArkansDS components only.

## 1. Minimal copy

| Element | Rule |
|---|---|
| Page and section titles | One short title, 4 words or fewer. A page inside a home chapter reuses the chapter's name (for example the studio steps reuse "Layout", "Dimensions", …). |
| Intro lines | None that restate the title. A page earns a lead only on the home's chapters. |
| Step titles | The step name itself, not a sentence ("Layout", not "Select your layout"). |
| Buttons | 3 words or fewer. "Next" names where it goes ("Dimensions →"). |
| Helper text | Not under controls. If it is needed, it goes behind an info icon (rule 2). |
| Status | Show a status only when it asks for action (warning or danger). The neutral state is not repeated on every screen. |

## 2. Info-icon rule

Explanatory text (what a layout is, how to measure, what a fuel choice means, why a value is a planning value) sits behind one **info icon next to the title it explains**, never as paragraphs under the controls.

- Component: `InfoTip` (`src/layout/InfoTip.tsx`): ArkansDS `Popover` opened by an icon-only `Button` with an `Info` icon and an accessible name ("About Layout").
- It opens on press, not on hover, so it works on touch and with a keyboard. `Tooltip` stays for naming icon buttons only (its own DS rule: never essential text in a tooltip).
- One info icon per title. Content: short paragraphs or a term list, 40 characters wide.

## 3. First-visit rule (the blue info message)

The blue `InlineAlert` (info) is for **first-time visitors** only.

- It sits **under the page title**, never inside a step or a form.
- It has a "Got it" button. Once dismissed it does not come back on that device (`localStorage` key `skd.seen.<page>`).
- Its text always stays one press away in the page title's info icon, with the same `Info` icon, so nothing is lost after dismissal.
- Component: `FirstVisitNote` (`src/layout/InfoTip.tsx`).

## 4. What never gets cut

Minimal copy never removes content-integrity or safety meaning (CLAUDE.md): "pending professional validation", "not construction-ready until SKD verifies it", "planning values, not construction drawings", "prices confirmed after the site assessment". These may be shortened or moved behind the info icon, but must stay reachable on the page, and review screens keep them visible.

## 5. Applied

- Studio (2026-12-07): intro removed; step titles are the step names; all field hints and the measuring note moved into each step's info icon; layout tiles show name and plan only, descriptions in the Layout info icon; status shown only when it needs action (always on Review); toolbar labels shortened; "Next" names the next step; first-visit note under the title.
- Book a Visit (2026-12-07): same frame as the studio; one step name per screen with its info icon; first-visit note under the title.
- Home: titles already short; chapter leads kept as the home is the overview. Re-check new sections against this file.
