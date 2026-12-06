/**
 * Images shown after the 3D render ("from line to render to real kitchen"). Two kinds, never mixed up:
 * - `project-photo`: a real SKD project, shown only when SKD has confirmed the right to use it (`rightsVerified`).
 * - `conceptual`: an AI or artist image for inspiration (spec §10). Always labeled "Conceptual"; never replaces the
 *   drawing or geometry, and never presented as an SKD project.
 * Intentionally empty until SKD supplies photos or approves conceptual images.
 */
import type { FamilyId, LayoutId } from './catalog.ts';

export interface RenderImage {
  id: string;
  kind: 'project-photo' | 'conceptual';
  /** Path under /public or an imported asset URL. */
  src: string;
  alt: { en: string; es: string };
  layout: LayoutId;
  family?: FamilyId;
  credit: string;
  rightsVerified: boolean;
}

export const RENDER_IMAGES: RenderImage[] = [];

/** Best image for a design: same layout, same family first, real photos before conceptual ones. */
export function imageFor(layout: LayoutId, family: FamilyId | null, images: RenderImage[] = RENDER_IMAGES): RenderImage | null {
  const usable = images.filter((i) => i.layout === layout && (i.kind === 'conceptual' || i.rightsVerified));
  const score = (i: RenderImage) => (i.family && i.family === family ? 2 : 0) + (i.kind === 'project-photo' ? 1 : 0);
  return usable.sort((a, b) => score(b) - score(a))[0] ?? null;
}
