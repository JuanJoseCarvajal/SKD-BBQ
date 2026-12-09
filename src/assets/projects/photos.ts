/**
 * Real SKD project photos, used for atmosphere on the home page.
 *
 * Rules (see docs/ROADMAP.md, "content integrity"):
 * - Only photos of work SKD actually built, supplied by SKD (originals or their own Instagram posts).
 * - Enhancement is limited to crop, exposure/colour balance, sharpening and web export. No content is added or removed.
 * - Metadata is only what the source shows (place and date). Do not invent client names, budgets or durations.
 * - AI-generated or composited images do not belong here; they must be labelled as conceptual elsewhere.
 *
 * Until SKD's files arrive this list is empty and the page falls back to the studio's own drawings.
 */
export interface ProjectPhoto {
  /** Default image (≈1600 px wide). */
  src: string;
  /** Responsive candidates, e.g. "a-960.webp 960w, a-1600.webp 1600w". */
  srcSet?: string;
  width: number;
  height: number;
  alt: string;
  /** As shown on the source post, e.g. "Boca Raton, FL". */
  place?: string;
  /** ISO date of the source post. */
  date?: string;
  /** Link to the original post, when there is one. */
  sourceUrl?: string;
}

export const PROJECT_PHOTOS: readonly ProjectPhoto[] = [];
