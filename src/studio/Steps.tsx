import type { ReactNode } from 'react';
import { NumberField, RadioGroup, Select, TileGroup, ToggleButtonGroup } from '@arkansds/react';
import { FAMILY_IDS, LAYOUT_IDS, type FamilyId, type LayoutId } from '../domain/catalog.ts';
import {
  CLADDINGS, COUNTERTOPS, FUELS, LIMITS, RUN_ROLES, TONES, createConfiguration, withModules,
  type Cladding, type Configuration, type Countertop, type Fuel, type Tone,
} from '../domain/config.ts';
import { GRILL_SIZES, MODULE_TYPES, MODULES, type GrillSize, type ModuleGroup, type ModuleType } from '../domain/modules.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import { LayoutPlan } from '../pages/home/LayoutPlan.tsx';
import { IN_TO_CM, capitalize, type Units } from './format.ts';
import { InfoHeading } from '../layout/InfoTip.tsx';
import type { Dictionary } from '../i18n/en.ts';
import s from './Studio.module.css';

export interface StepProps {
  config: Configuration;
  update: (fn: (c: Configuration) => Configuration) => void;
  setLayout: (l: LayoutId) => void;
  units: Units;
  setUnits: (u: Units) => void;
}

const typesIn = (groups: ModuleGroup[], exclude: ModuleType[] = []) =>
  MODULE_TYPES.filter((t) => groups.includes(MODULES[t].group) && !exclude.includes(t));

/** Replaces the modules of the given types with `selected`, keeping existing placements. */
function setTypes(c: Configuration, scope: ModuleType[], selected: ModuleType[]): Configuration {
  const kept = c.modules.filter((m) => !scope.includes(m.type) || selected.includes(m.type));
  const added = withModules(c.layout, selected.filter((t) => !kept.some((m) => m.type === t)));
  return { ...c, family: null, modules: [...kept, ...added] };
}

export function LayoutStep({ config, update, setLayout }: StepProps) {
  const { t } = useI18n();
  const st = t.studio;
  return (
    <div className={s.stepBody}>
      <TileGroup label={st.layoutLabel} columns={3} value={[config.layout]}
        onChange={(v) => v[0] && setLayout(v[0] as LayoutId)}
        options={LAYOUT_IDS.map((id) => ({
          value: id, label: t.home.layouts[id].name,
          media: <span className={s.tilePlan}><LayoutPlan layout={id} /></span>,
        }))} />
      <Select label={st.family.label} value={config.family ?? 'none'}
        options={[{ value: 'none', label: st.family.none }, ...FAMILY_IDS.map((id) => ({ value: id, label: t.home.families[id].name }))]}
        onChange={(v) => {
          if (!v || v === 'none') return update((c) => ({ ...c, family: null }));
          const preset = createConfiguration({ family: v as FamilyId, layout: config.layout });
          update((c) => ({ ...c, family: v as FamilyId, grillSize: preset.grillSize, modules: preset.modules }));
        }} />
    </div>
  );
}

function LengthField({ label, hint, inches, units, limits, onChange }: {
  label: string; hint?: string; inches: number; units: Units; limits: { min: number; max: number }; onChange: (inches: number) => void;
}) {
  const metric = units === 'metric';
  const toUnit = (v: number) => (metric ? Math.round(v * IN_TO_CM) : v);
  return (
    <NumberField label={label} hint={hint} unit={metric ? 'centimeter' : 'inch'} value={toUnit(inches)}
      min={toUnit(limits.min)} max={toUnit(limits.max)} step={1}
      onChange={(v) => { if (Number.isFinite(v)) onChange(Math.round(metric ? v / IN_TO_CM : v)); }} />
  );
}

export function DimensionsStep({ config, update, units, setUnits }: StepProps) {
  const { t } = useI18n();
  const st = t.studio;
  const roles = RUN_ROLES[config.layout];
  return (
    <div className={s.stepBody}>
      <p className={s.legend} aria-hidden="true">{st.dims.units}</p>
      <ToggleButtonGroup label={st.dims.units} size="sm" value={[units]} onChange={(v) => v[0] && setUnits(v[0] as Units)}
        items={[{ id: 'imperial', label: st.dims.imperial }, { id: 'metric', label: st.dims.metric }]} />
      {roles.map((role, i) => (
        <LengthField key={`${config.layout}-${i}`} label={st.dims.run[role]}
          inches={config.lengths[i]} units={units} limits={LIMITS.length}
          onChange={(v) => update((c) => ({ ...c, lengths: c.lengths.map((x, k) => (k === i ? v : x)) }))} />
      ))}
      <LengthField label={st.dims.depth} inches={config.depth} units={units} limits={LIMITS.depth}
        onChange={(v) => update((c) => ({ ...c, depth: v }))} />
      {roles.length > 1 && (roles.includes('front') || roles.includes('island')) ? (
        <LengthField label={st.dims.aisle} inches={config.aisle} units={units} limits={LIMITS.aisle}
          onChange={(v) => update((c) => ({ ...c, aisle: v }))} />
      ) : null}
    </div>
  );
}

function Placement({ config, update, scope }: { config: Configuration; update: StepProps['update']; scope: ModuleType[] }) {
  const { t } = useI18n();
  const st = t.studio;
  const roles = RUN_ROLES[config.layout];
  const placed = config.modules.map((m, i) => ({ ...m, i })).filter((m) => scope.includes(m.type));
  if (roles.length < 2 || !placed.length) return null;
  return (
    <fieldset className={s.fieldset}>
      <legend className={s.legend}>{st.placement.title}</legend>
      {placed.map((m) => (
        <Select key={m.i} label={st.placement.item(st.modules[m.type])} value={String(m.run)}
          options={roles.map((r, k) => ({ value: String(k), label: capitalize(st.runNames[r]) }))}
          onChange={(v) => v != null && update((c) => ({ ...c, modules: c.modules.map((x, k) => (k === m.i ? { ...x, run: Number(v) } : x)) }))} />
      ))}
    </fieldset>
  );
}

export function CookingStep({ config, update }: StepProps) {
  const { t } = useI18n();
  const st = t.studio;
  const extras = typesIn(['cooking'], ['grill']);
  const hasGrill = config.modules.some((m) => m.type === 'grill');
  return (
    <div className={s.stepBody}>
      <Select label={st.cooking.grillSize} value={hasGrill ? String(config.grillSize) : 'none'}
        options={[...GRILL_SIZES.map((n) => ({ value: String(n), label: st.cooking.grillSizes[n] })), { value: 'none', label: st.cooking.noGrill }]}
        onChange={(v) => {
          if (v === 'none') return update((c) => setTypes(c, ['grill'], []));
          if (v) update((c) => ({ ...setTypes(c, ['grill'], ['grill']), grillSize: Number(v) as GrillSize }));
        }} />
      <TileGroup label={st.cooking.extras} selectionMode="multiple" columns={3}
        value={config.modules.filter((m) => extras.includes(m.type)).map((m) => m.type)}
        onChange={(v) => update((c) => setTypes(c, extras, v as ModuleType[]))}
        options={extras.map((type) => ({ value: type, label: st.modules[type] }))} />
      <RadioGroup label={st.cooking.fuel} orientation="horizontal" value={config.fuel}
        onChange={(v) => update((c) => ({ ...c, fuel: v as Fuel }))}
        options={FUELS.map((f) => ({ value: f, label: st.cooking.fuels[f] }))} />
      <Placement config={config} update={update} scope={typesIn(['cooking'])} />
    </div>
  );
}

export function FeaturesStep({ config, update }: StepProps) {
  const { t } = useI18n();
  const st = t.studio;
  const scope = typesIn(['refrigeration', 'water', 'storage']);
  return (
    <div className={s.stepBody}>
      <TileGroup label={st.features.label} selectionMode="multiple" columns={2}
        value={config.modules.filter((m) => scope.includes(m.type)).map((m) => m.type)}
        onChange={(v) => update((c) => setTypes(c, scope, v as ModuleType[]))}
        options={scope.map((type) => ({ value: type, label: st.modules[type] }))} />
      <Placement config={config} update={update} scope={scope} />
    </div>
  );
}

export function MaterialsStep({ config, update }: StepProps) {
  const { t } = useI18n();
  const mt = t.studio.materials;
  return (
    <div className={s.stepBody}>
      <TileGroup label={mt.countertop} columns={2} value={config.countertop ? [config.countertop] : []}
        onChange={(v) => update((c) => ({ ...c, countertop: (v[0] as Countertop) ?? null }))}
        options={COUNTERTOPS.map((m) => ({ value: m, label: mt.countertops[m] }))} />
      <TileGroup label={mt.cladding} columns={2} value={config.cladding ? [config.cladding] : []}
        onChange={(v) => update((c) => ({ ...c, cladding: (v[0] as Cladding) ?? null }))}
        options={CLADDINGS.map((m) => ({ value: m, label: mt.claddings[m] }))} />
      <p className={s.legend} aria-hidden="true">{mt.tone}</p>
      <ToggleButtonGroup label={mt.tone} value={[config.tone]} onChange={(v) => v[0] && update((c) => ({ ...c, tone: v[0] as Tone }))}
        items={TONES.map((tone) => ({ id: tone, label: mt.tones[tone] }))} />
    </div>
  );
}

export function StepSection({ id, title, info, children }: { id: string; title: string; info?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={`step-${id}`} className={s.step}>
      <InfoHeading tip={info}><h2 id={`step-${id}`} className={s.stepTitle} tabIndex={-1}>{title}</h2></InfoHeading>
      {children}
    </section>
  );
}

/** What used to be helper text under each control: now one press away, behind the step title's info icon. */
export function stepInfo(id: string, t: Dictionary): ReactNode {
  const st = t.studio;
  switch (id) {
    case 'layout':
      return (<>
        <dl>{LAYOUT_IDS.map((l) => <div key={l}><dt>{t.home.layouts[l].name}</dt><dd>{t.home.layouts[l].body}</dd></div>)}</dl>
        <p>{st.family.label}: {st.family.hint}</p>
      </>);
    case 'dimensions':
      return (<><p>{st.dims.runHint}</p><p>{st.dims.depth}: {st.dims.depthHint}</p><p>{st.dims.notSure}</p></>);
    case 'cooking':
      return <p>{st.cooking.fuel}: {st.cooking.fuelHint}</p>;
    case 'materials':
      return <p>{st.materials.hint}</p>;
    case 'review':
      return <p>{st.statusNote}</p>;
    default:
      return null;
  }
}
