export type Units = 'imperial' | 'metric';

export const IN_TO_CM = 2.54;

/** 150 → 12′ 6″ (imperial) or 3.81 m (metric). */
export function formatLength(inches: number, units: Units): string {
  if (units === 'metric') {
    const cm = inches * IN_TO_CM;
    return cm >= 100 ? `${(cm / 100).toFixed(2)} m` : `${Math.round(cm)} cm`;
  }
  const r = Math.round(inches);
  const ft = Math.floor(r / 12);
  const inch = r % 12;
  if (!ft) return `${inch}″`;
  return inch ? `${ft}′ ${inch}″` : `${ft}′`;
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
