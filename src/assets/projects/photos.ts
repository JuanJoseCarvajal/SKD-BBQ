/**
 * Real SKD project photos, used for atmosphere on the home page.
 *
 * Rules (see docs/ROADMAP.md, "content integrity"):
 * - Only photos of work SKD actually built, supplied by SKD (originals or their own Instagram posts).
 * - Enhancement is limited to crop, exposure/colour balance, sharpening and web export. No content is added or removed.
 * - Metadata is only what the source shows (place and date). Do not invent client names, budgets or durations.
 * - AI-generated or composited images do not belong here; they must be labelled as conceptual elsewhere.
 *
 * Source: photos of SKD projects supplied by SKD's owner from SKD's Instagram (2026-12-07), retouched with
 * scripts in docs/research/photo-retouch.md. Place and date are not shown on the screenshots, so they are left out.
 * Layout tags are read from the photos and need SKD's confirmation.
 */
import type { LayoutId } from '../../domain/catalog.ts';
import type { BuildStage } from '../../domain/scene.ts';

export interface ProjectPhoto {
  id: string;
  /** Default (largest) image. */
  src: string;
  /** Responsive candidates. */
  srcSet?: string;
  width: number;
  height: number;
  alt: { en: string; es: string };
  /** As shown on the source post, e.g. "Boca Raton, FL". */
  place?: string;
  /** ISO date of the source post. */
  date?: string;
  /** Link to the original post, when there is one. */
  sourceUrl?: string;
  /** Build stage the photo shows; `finished` for completed kitchens. */
  stage: BuildStage;
  /** Layout of the built kitchen; lets the 3D model end on a matching real kitchen. */
  layout?: LayoutId;
}

const base = import.meta.env.BASE_URL;
const p = (file: string) => `${base}projects/${file}`;
const s = (...c: [string, number][]) => c.map(([f, w]) => `${p(f)} ${w}w`).join(', ');

export const PROJECT_PHOTOS: readonly ProjectPhoto[] = [
  { id: 'u-golf-wide', src: p('u-golf-wide-1600.webp'), srcSet: s(['u-golf-wide-960.webp', 960], ['u-golf-wide-1600.webp', 1600]), width: 1600, height: 1166, stage: 'finished', layout: 'u-shaped',
    alt: { en: "Finished U-shaped outdoor kitchen with a built-in grill, refrigerator and grey stone countertops, facing a golf course under palm trees.", es: "Cocina exterior en U terminada con parrilla empotrada, refrigerador y encimeras de piedra gris, frente a un campo de golf bajo palmeras." } },
  { id: 'pergola-canal', src: p('pergola-canal-1600.webp'), srcSet: s(['pergola-canal-960.webp', 960], ['pergola-canal-1600.webp', 1600]), width: 1600, height: 1333, stage: 'finished', layout: 'l-shaped',
    alt: { en: "L-shaped outdoor kitchen and bar under a wood pergola, with stacked stone and a built-in grill, overlooking a canal.", es: "Cocina exterior y barra en L bajo una pérgola de madera, con piedra apilada y parrilla empotrada, frente a un canal." } },
  { id: 'u-golf-sink', src: p('u-golf-sink-1526.webp'), srcSet: s(['u-golf-sink-960.webp', 960], ['u-golf-sink-1526.webp', 1526]), width: 1526, height: 1126, stage: 'finished',
    alt: { en: "Stone countertop with an undermount sink and pull-down faucet, with the rest of the U-shaped kitchen behind it.", es: "Encimera de piedra con fregadero bajo cubierta y grifo extraíble, con el resto de la cocina en U detrás." } },
  { id: 'u-golf-front', src: p('u-golf-front-1518.webp'), srcSet: s(['u-golf-front-960.webp', 960], ['u-golf-front-1518.webp', 1518]), width: 1518, height: 1134, stage: 'finished',
    alt: { en: "U-shaped outdoor kitchen with a waterfall stone bar, slatted cladding and stainless steel doors and drawers.", es: "Cocina exterior en U con barra de piedra en cascada, revestimiento de listones y puertas y cajones de acero inoxidable." } },
  { id: 'kamado-linear', src: p('kamado-linear-1172.webp'), srcSet: s(['kamado-linear-960.webp', 960], ['kamado-linear-1172.webp', 1172]), width: 1172, height: 1592, stage: 'finished', layout: 'linear',
    alt: { en: "Linear outdoor kitchen in a screened patio: red kamado on a raised granite ledge, built-in grill, turquoise doors and a stainless refrigerator.", es: "Cocina exterior lineal en un patio con malla: kamado rojo sobre un nivel de granito, parrilla empotrada, puertas turquesa y refrigerador de acero inoxidable." } },
  { id: 'kamado-side', src: p('kamado-side-1130.webp'), srcSet: s(['kamado-side-960.webp', 960], ['kamado-side-1130.webp', 1130]), width: 1130, height: 1430, stage: 'finished',
    alt: { en: "Side view of a red kamado on a granite ledge next to a built-in grill with turquoise doors and dark slatted cladding.", es: "Vista lateral de un kamado rojo sobre granito junto a una parrilla empotrada con puertas turquesa y revestimiento de listones oscuros." } },
  { id: 'grill-detail', src: p('grill-detail-1150.webp'), srcSet: s(['grill-detail-960.webp', 960], ['grill-detail-1150.webp', 1150]), width: 1150, height: 1604, stage: 'finished',
    alt: { en: "Close-up of a built-in gas grill with turquoise control panel and doors, granite countertop and dark slatted cladding.", es: "Detalle de una parrilla de gas empotrada con panel y puertas turquesa, encimera de granito y revestimiento de listones oscuros." } },
  { id: 'frame-l-a', src: p('frame-l-a-1430.webp'), srcSet: s(['frame-l-a-960.webp', 960], ['frame-l-a-1430.webp', 1430]), width: 1430, height: 848, stage: 'structure',
    alt: { en: "Galvanized steel frame of an L-shaped outdoor kitchen on a covered concrete patio, before boarding.", es: "Estructura de acero galvanizado de una cocina exterior en L sobre un patio de concreto cubierto, antes de colocar las placas." } },
  { id: 'frame-l-b', src: p('frame-l-b-1530.webp'), srcSet: s(['frame-l-b-960.webp', 960], ['frame-l-b-1530.webp', 1530]), width: 1530, height: 1112, stage: 'utilities',
    alt: { en: "The same steel frame from another angle, with a service pipe at the end of the run against the wall.", es: "La misma estructura de acero desde otro ángulo, con un tubo de servicio al final del tramo junto a la pared." } },
  { id: 'board-l', src: p('board-l-1472.webp'), srcSet: s(['board-l-960.webp', 960], ['board-l-1472.webp', 1472]), width: 1472, height: 930, stage: 'equipment',
    alt: { en: "L-shaped kitchen in cement board, with the openings for the grill and appliances cut out.", es: "Cocina en L en placa de cemento, con los huecos para la parrilla y los equipos ya recortados." } },
  { id: 'primed-l', src: p('primed-l-1528.webp'), srcSet: s(['primed-l-960.webp', 960], ['primed-l-1528.webp', 1528]), width: 1528, height: 1062, stage: 'surfaces',
    alt: { en: "The same L-shaped kitchen finished in white textured stucco, with stacked stone starting on the end panel.", es: "La misma cocina en L terminada en estuco blanco texturizado, con piedra apilada empezando en el panel del extremo." } },
  { id: 'veneer-l', src: p('veneer-l-1492.webp'), srcSet: s(['veneer-l-960.webp', 960], ['veneer-l-1492.webp', 1492]), width: 1492, height: 1128, stage: 'surfaces',
    alt: { en: "Stacked white stone veneer wrapping the bar side of the L-shaped kitchen.", es: "Piedra apilada blanca revistiendo el lado de la barra de la cocina en L." } },
  { id: 'counter-install', src: p('counter-install-1192.webp'), srcSet: s(['counter-install-960.webp', 960], ['counter-install-1192.webp', 1192]), width: 1192, height: 1102, stage: 'surfaces',
    alt: { en: "Installers setting a grey granite countertop with an undermount sink on an outdoor kitchen under a loggia.", es: "Instaladores colocando una encimera de granito gris con fregadero bajo cubierta en una cocina exterior bajo una logia." } },
  { id: 'board-linear', src: p('board-linear-1600.webp'), srcSet: s(['board-linear-960.webp', 960], ['board-linear-1600.webp', 1600]), width: 1600, height: 1502, stage: 'equipment',
    alt: { en: "An installer working on a linear kitchen in cement board, with the grill opening cut out, next to a modern house.", es: "Un instalador trabajando en una cocina lineal en placa de cemento, con el hueco de la parrilla recortado, junto a una casa moderna." } },
];

/** Photo of a real SKD kitchen with this layout, if one is tagged. Never a photo of another layout. */
export function photoForLayout(layout: LayoutId, photos: readonly ProjectPhoto[] = PROJECT_PHOTOS): ProjectPhoto | null {
  return photos.find((x) => x.layout === layout && x.stage === 'finished') ?? null;
}

/** First photo of a build stage, for the line-to-kitchen story. */
export function photoForStage(stage: BuildStage, photos: readonly ProjectPhoto[] = PROJECT_PHOTOS): ProjectPhoto | null {
  return photos.find((x) => x.stage === stage) ?? null;
}

export const FINISHED_PHOTOS = PROJECT_PHOTOS.filter((x) => x.stage === 'finished');
export const photoById = (id: string) => PROJECT_PHOTOS.find((x) => x.id === id) ?? null;
