import type { bookEn } from './book.en.ts';

/** Book a Visit copy (Spanish). Kept in sync with book.en.ts. */
export const bookEs: typeof bookEn = {
  title: 'Agenda una visita',
  proposalTitle: 'Solicita una propuesta',
  info: {
    label: 'Sobre la visita',
    body: 'Un asesor visita, mide tu espacio y revisa gas, electricidad y agua. Tu diseño no está listo para construir hasta entonces.',
    coverage: 'Confirmamos tu zona y la fecha de la visita al responderte.',
  },
  stepsLabel: 'Pasos de la reserva',
  steps: { project: 'Proyecto', place: 'Lugar', utilities: 'Instalaciones', plans: 'Planes', visit: 'Visita', contact: 'Contacto' },
  stepInfo: {
    project: 'Cuéntanos dónde va la cocina. El diseño es opcional.',
    place: 'Un valor aproximado está bien. El asesor mide en sitio.',
    utilities: 'Elige "No sé" si no lo sabes. Un profesional con licencia confirma cada conexión en sitio.',
    plans: 'Opcional. Nos ayuda a preparar la visita.',
    visit: 'Solo preferencias. Confirmamos contigo la fecha y la hora exactas.',
    contact: 'Usamos estos datos para coordinar tu visita.',
  },
  about: (step: string) => `Sobre ${step}`,
  project: {
    property: 'Propiedad',
    properties: { house: 'Casa', townhome: 'Casa adosada', condo: 'Apartamento', commercial: 'Comercial' },
    space: 'Espacio',
    spaces: { patio: 'Patio', 'pool-deck': 'Zona de piscina', lawn: 'Jardín', rooftop: 'Terraza o balcón', other: 'Otro' },
    design: 'Tu diseño',
    noDesign: 'Aún sin diseño',
    startDesign: 'Empezar un diseño',
    editDesign: 'Editar diseño',
    designSummary: (layout: string, items: number) => `${layout} · ${items} elementos`,
  },
  place: { zip: 'Código postal', zipError: 'Escribe un código postal de 5 dígitos.', size: 'Tamaño aproximado', sizeExample: 'Por ejemplo 12 ft por 8 ft', fromDesign: 'De tu diseño' },
  utilities: {
    gas: 'Línea de gas cerca', power: 'Electricidad exterior', water: 'Agua y desagüe',
    answers: { yes: 'Sí', no: 'No', 'not-sure': 'No sé' },
  },
  plans: {
    timing: 'Cuándo construir',
    timings: { asap: 'Lo antes posible', '1-3': 'En 1 a 3 meses', '3-6': 'En 3 a 6 meses', exploring: 'Solo explorando' },
    budget: 'Presupuesto (opcional)',
    notes: 'Lo más importante para ti (opcional)',
  },
  visit: {
    days: 'Días preferidos',
    dayNames: { mon: 'Lun', tue: 'Mar', wed: 'Mié', thu: 'Jue', fri: 'Vie', sat: 'Sáb' },
    time: 'Horario preferido',
    times: { morning: 'Mañana', midday: 'Mediodía', afternoon: 'Tarde' },
  },
  contact: {
    name: 'Nombre completo', email: 'Correo', phone: 'Teléfono',
    method: 'Contactarme por', methods: { email: 'Correo', phone: 'Llamada', text: 'Mensaje de texto' },
    required: 'Obligatorio.',
    reachError: 'Agrega un correo o un teléfono.',
    emailError: 'Escribe un correo válido.',
  },
  nav: { back: 'Atrás', send: 'Enviar solicitud' },
  fixErrors: 'Revisa los campos marcados.',
  sent: {
    title: 'Solicitud guardada',
    body: 'La reserva en línea aún no está conectada, así que no se envió nada. Tu solicitud quedó guardada en este dispositivo.',
    close: 'Cerrar',
  },
  photoNote: 'Proyecto real de SKD',
  close: 'Cerrar',
};
