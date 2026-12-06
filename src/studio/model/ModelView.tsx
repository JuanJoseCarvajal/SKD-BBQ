/**
 * 3D model of the configuration (spec §10, roadmap Phase 7), composed from ArkansDS controls around a lazily loaded
 * WebGL canvas. Two uses:
 * - `controls="full"` in the Design Studio: views, zoom and rotate buttons, build sequence, dimensions, selection.
 * - `controls="none"` for the home page story, where the page scroll drives the build stage.
 */
import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, Select, Switch, ToggleButtonGroup, Tooltip } from '@arkansds/react';
import { Play, RotateCcw, RotateCw, Square, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import type { Configuration, Geometry } from '../../domain/config.ts';
import { RUN_ROLES } from '../../domain/config.ts';
import { MODULES } from '../../domain/modules.ts';
import { previewMaterials } from '../../domain/materialPreview.ts';
import { BUILD_STAGES, VIEWS, buildScene, stageIndex, type BuildStage, type View } from '../../domain/scene.ts';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { capitalize, formatLength, type Units } from '../format.ts';
import type { CameraApi, LabelAnchor } from './KitchenCanvas.tsx';
import { useThemeTokens } from './useThemeTokens.ts';
import s from './ModelView.module.css';

const KitchenCanvas = lazy(() => import('./KitchenCanvas.tsx'));

class WebGLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

const mid = (a: [number, number, number], b: [number, number, number]): [number, number, number] =>
  [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

interface Props {
  config: Configuration;
  geometry: Geometry;
  units: Units;
  controls?: 'full' | 'none';
  blockedRuns?: number[];
  /** Shown instead of the model when WebGL is not available (for example the SVG axonometric). */
  fallback?: ReactNode;
  /** Controlled build stage; uncontrolled (starts finished) when omitted. */
  stage?: BuildStage;
  onStageChange?: (s: BuildStage) => void;
  /** Accessible name prefix, e.g. for the home story. */
  className?: string;
}

export function ModelView({ config, geometry, units, controls = 'full', blockedRuns = [], fallback, stage: stageProp, onStageChange, className }: Props) {
  const { t } = useI18n();
  const m = t.model;
  const st = t.studio;
  const tokens = useThemeTokens();
  const [ownStage, setOwnStage] = useState<BuildStage>('finished');
  const stage = stageProp ?? ownStage;
  const setStage = (x: BuildStage) => { setOwnStage(x); onStageChange?.(x); };
  const [view, setView] = useState<View>('perspective');
  const [showDims, setShowDims] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [canRender] = useState(webglAvailable);
  const cameraApi = useRef<CameraApi | null>(null);
  const labelRefs = useRef(new Map<string, HTMLElement>());

  const scene = useMemo(() => buildScene(config, geometry), [config, geometry]);
  const materials = useMemo(() => previewMaterials(config), [config]);
  const sel = selected != null ? scene.modules.find((x) => x.index === selected) ?? null : null;
  useEffect(() => { if (selected != null && !sel) setSelected(null); }, [selected, sel]);

  // Play: step through the sequence from the footprint, one stage at a time.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const k = stageIndex(stage);
      if (k >= BUILD_STAGES.length - 1) { setPlaying(false); return; }
      setStage(BUILD_STAGES[k + 1]);
    }, 1600);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, stage]);

  const dims = showDims ? scene.dimensions.filter((d) => d.kind !== 'module' || d.module === selected) : [];
  const labels: (LabelAnchor & { text: string; accent?: boolean })[] = [
    ...dims.map((d) => ({ id: d.id, at: mid(d.a, d.b), stage: d.stage, text: formatLength(d.valueIn, units), accent: d.kind === 'module' })),
    ...(sel ? [{ id: `sel-${sel.index}`, at: [sel.anchor[0], sel.anchor[1] + 20, sel.anchor[2]] as [number, number, number], stage: 'equipment' as const, text: st.modules[sel.type], accent: true }] : []),
  ];

  const layoutName = t.home.layouts[config.layout].name;
  const stageName = m.stages[stage].name;
  const k = stageIndex(stage);
  const frameKey = `${config.layout}|${resetKey}`;

  if (!canRender && fallback) return <>{fallback}</>;
  const canvas = canRender ? (
    <WebGLBoundary fallback={fallback ?? <p className={s.fallback}>{m.unavailable}</p>}>
      <Suspense fallback={<p className={s.fallback}>{m.loading}</p>}>
        <KitchenCanvas scene={scene} stage={stage} view={view} frameKey={frameKey} showDimensions={showDims} blockedRuns={blockedRuns}
          selected={selected} onSelect={controls === 'full' ? setSelected : () => {}} colors={tokens.colors} materials={materials}
          durationMs={tokens.durationMs} reducedMotion={tokens.reducedMotion} cameraApi={cameraApi}
          labels={labels} labelRefs={labelRefs} />
      </Suspense>
    </WebGLBoundary>
  ) : <p className={s.fallback}>{m.unavailable}</p>;

  const iconButton = (label: string, icon: typeof ZoomIn, onClick: () => void) => (
    <Tooltip content={label}>
      <Button variant="secondary" size="sm" aria-label={label} onClick={onClick}><Icon icon={icon} size="sm" /></Button>
    </Tooltip>
  );

  return (
    <figure className={`${s.figure} ${className ?? ''}`}>

      <div className={s.viewport} role="img" aria-label={m.label(layoutName, stageName)}>
        {canvas}
        <div className={s.labels} aria-hidden="true">
          {labels.map((l) => (
            <span key={l.id} className={`${s.label} ${l.accent ? s.labelAccent : ''}`}
              ref={(el) => { if (el) labelRefs.current.set(l.id, el); else labelRefs.current.delete(l.id); }}>{l.text}</span>
          ))}
        </div>
        <p className={s.fig} aria-hidden="true">
          <span className={s.figNum}>{m.fig(k + 1)}</span> {stageName}
        </p>
      </div>
      {controls === 'full' ? (
        <div className={s.toolbar}>
          <ToggleButtonGroup label={m.view.label} size="sm" value={[view]} disallowEmptySelection
            onChange={(v) => v[0] && setView(v[0] as View)} items={VIEWS.map((x) => ({ id: x, label: m.view[x] }))} />
          <div className={s.cameraButtons} role="group" aria-label={m.view.label}>
            {iconButton(m.camera.zoomIn, ZoomIn, () => cameraApi.current?.zoom(0.8))}
            {iconButton(m.camera.zoomOut, ZoomOut, () => cameraApi.current?.zoom(1.25))}
            {iconButton(m.camera.rotateLeft, RotateCcw, () => cameraApi.current?.rotate(-45))}
            {iconButton(m.camera.rotateRight, RotateCw, () => cameraApi.current?.rotate(45))}
            {iconButton(m.camera.reset, Maximize, () => { setResetKey((n) => n + 1); cameraApi.current?.reset(); })}
          </div>
          <Switch checked={showDims} onChange={setShowDims}>{m.dimensions}</Switch>
        </div>
      ) : null}

      {controls === 'full' ? (
        <>
          <div className={s.sequence}>
            <div className={s.stages}>
              <ToggleButtonGroup label={m.stagesLabel} size="sm" value={[stage]} disallowEmptySelection
                onChange={(v) => { if (v[0]) { setPlaying(false); setStage(v[0] as BuildStage); } }}
                items={BUILD_STAGES.map((x, i) => ({ id: x, label: `${String(i + 1).padStart(2, '0')} ${m.stages[x].name}` }))} />
            </div>
            <Button variant="secondary" size="sm" onClick={() => {
              if (playing) return setPlaying(false);
              setStage('footprint');
              setPlaying(true);
            }}>
              <Icon icon={playing ? Square : Play} size="sm" /> {playing ? m.stop : m.play}
            </Button>
          </div>
          <p className={s.stageBody} aria-live="polite">
            <strong>{m.fig(k + 1)} · {stageName}.</strong> {m.stages[stage].body}
          </p>
          {k >= stageIndex('utilities') && scene.utilities.length ? (
            <ul className={s.legend} aria-label={m.utilities.label}>
              {(['gas', 'electrical', 'water'] as const).filter((u) => scene.utilities.some((x) => x.utility === u)).map((u) => (
                <li key={u}><span className={`${s.swatch} ${s[u]}`} aria-hidden="true" />{m.utilities[u]}</li>
              ))}
            </ul>
          ) : null}
          <div className={s.selection}>
            <Select label={m.select.label} value={selected == null ? 'none' : String(selected)}
              onChange={(v) => setSelected(v == null || v === 'none' ? null : Number(v))}
              options={[{ value: 'none', label: m.select.none }, ...[...scene.modules].sort((a, b) => a.index - b.index)
                .map((x) => ({ value: String(x.index), label: `${st.modules[x.type]} · ${capitalize(st.runNames[RUN_ROLES[config.layout][x.run]])}` }))]} />
            {sel ? (
              <div className={s.detailsWrap}>
              <dl className={s.details}>
                <div><dt>{m.selected.width}</dt><dd>{formatLength(sel.width, units)}</dd></div>
                <div><dt>{m.selected.run}</dt><dd>{capitalize(st.runNames[RUN_ROLES[config.layout][sel.run]])}</dd></div>
                <div><dt>{m.selected.needs}</dt><dd>{MODULES[sel.type].utilities.map((u) => m.utilities[u]).join(', ') || m.selected.needsNone}</dd></div>
              </dl>
              <p className={s.note}>{m.selected.pending}</p>
              </div>
            ) : null}
          </div>
          <p className={s.note}>{m.howTo}</p>
        </>
      ) : null}
      <figcaption className={s.note}>{m.disclaimer}</figcaption>
    </figure>
  );
}
