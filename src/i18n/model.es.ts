import type { modelEn } from './model.en.ts';
type W<T> = T extends string ? string : T extends (...a: infer A) => infer R ? (...a: A) => R : { [K in keyof T]: W<T[K]> };

/** Copy del modelo 3D (español). */
export const modelEs: W<typeof modelEn> = {
  loading: 'Preparando tu vista 3D…',
  unavailable: 'La vista 3D no está disponible en este dispositivo o navegador. Tu plano 2D tiene todas las medidas.',
  label: (layout: string, stage: string) => `Modelo 3D de tu cocina exterior ${layout}, en la etapa ${stage}.`,
  view: { label: 'Vista de cámara', perspective: 'Perspectiva', top: 'Planta', front: 'Frente' },
  camera: { zoomIn: 'Acercar', zoomOut: 'Alejar', rotateLeft: 'Girar a la izquierda', rotateRight: 'Girar a la derecha', reset: 'Restablecer vista' },
  howTo: 'Arrastra para girar, usa la rueda o pellizca para acercar, o usa los botones de cámara. Selecciona un nodo del modelo para ver ese elemento.',
  howToEarly: 'Arrastra para girar, usa la rueda o pellizca para acercar, o usa los botones de cámara. Los nodos de cada elemento aparecen desde la etapa Equipos.',
  hotspots: 'Elementos de tu diseño',
  dimensions: 'Mostrar medidas',
  stagesLabel: 'Secuencia de construcción',
  modes: { label: 'Vista del modelo', footprint: 'Líneas', equipment: 'Estructura', finished: 'Render' },
  play: 'Ver la construcción',
  stop: 'Detener',
  fig: (n: number) => `Fig. ${String(n).padStart(2, '0')}`,
  stages: {
    footprint: { name: 'Huella', body: 'El contorno de cada tramo en el suelo, con los largos, la profundidad y el pasillo que ingresaste.' },
    structure: { name: 'Estructura', body: 'La estructura base sube hasta la altura de la encimera. Se dibuja una sección en cada extremo y en cada borde de equipo. SKD define el método constructivo.' },
    utilities: { name: 'Instalaciones', body: 'Dónde se necesita gas, electricidad y agua. Los recorridos son esquemáticos: un profesional con licencia dimensiona y traza cada conexión en sitio.' },
    equipment: { name: 'Equipos', body: 'Electrodomésticos, cajones y puertas en su lugar, con el espacio que cada puerta necesita para abrir.' },
    surfaces: { name: 'Superficies', body: 'La encimera y los acabados cierran la estructura.' },
    finished: { name: 'Terminado', body: 'Tus materiales y tu gama de color aplicados, como ilustración de la cocina terminada.' },
  },
  utilities: { label: 'Líneas de instalaciones', gas: 'Gas', electrical: 'Electricidad', water: 'Agua' },
  selected: {
    width: 'Ancho de planificación',
    run: 'Ubicación',
    needs: 'Necesita',
    needsNone: 'Sin instalaciones',
    pending: 'Tamaño de planificación. SKD confirma el modelo exacto, el recorte y las distancias.',
  },
  image: {
    label: 'Vista terminada',
    render: 'Render 3D',
    photo: 'Proyecto real',
    projectPhoto: 'Proyecto real de SKD',
  },
  disclaimerShort: 'Modelo ilustrativo. Valores de planificación, no planos de construcción.',
  disclaimer: 'Modelo ilustrativo dibujado a escala con tus medidas. Las alturas, las formas de los equipos, los colores y los recorridos de instalaciones son valores de planificación, no planos de construcción.',
};
