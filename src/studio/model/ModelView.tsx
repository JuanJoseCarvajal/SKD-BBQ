/**
 * 3D model of the configuration (spec §10, roadmap Phase 7), composed from ArkansDS controls around a lazily loaded
 * WebGL canvas drawn as glowing nodes and lines on a dark blueprint stage. Two uses:
 * - `controls="full"` in the Design Studio: views, zoom and rotate buttons, build sequence, dimensions, hotspots.
 * - `controls="none"` for the home page story, where the page scroll drives the build stage.
 */
import { Component, Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Icon, Switch, ToggleButtonGroup, Tooltip } from '@arkansds/react';
import { Play, RotateCcw, RotateCw, Square, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import type { Configuration, Geometry } from '../../domain/config.ts';
import { RUN_ROLES } from '../../domain/config.ts';
import { MODULES } from '../../domain/modules.ts';
import { previewMaterials } from '../../domain/materialPreview.ts';
import type { ProjectPhoto } from '../../assets/projects/photos.ts';
import { BUILD_STAGES, VIEWS, buildScene, stageIndex, type BuildStage, type Vec3, type View } from '../../domain/scene.ts';
import { useI18n } from '../../i18n/I18nProvider.tsx';
import { capitalize, formatLength, type Units } from '../format.ts';
import type { Anchor, CameraApi } from './KitchenCanvas.tsx';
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

const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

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
  /** Slow turntable while the model is on screen (home story). */
  autoRotate?: boolean;
  className?: string;
  /** Real SKD project photo shown at the finished stage. Only real, SKD-built work (see assets/projects/photos.ts). */
  photo?: ProjectPhoto | null;
  /** Fills its parent with no frame, badge, progress or caption: the page around it draws those (home story). */
  bare?: boolean;
  /** Fills its parent's height (full-screen studio): the viewport grows, the controls stay below it. */
  fill?: boolean;
}

const MODES = ['footprint', 'equipment', 'finished'] as const;

export function ModelView({ config, geometry, units, controls = 'full', blockedRuns = [], fallback, stage: stageProp, onStageChange, autoRotate, className, photo = null, bare = false, fill = false }: Props) {
  const { t, locale } = useI18n();
  const m = t.model;
  const st = t.studio;
  const viewportRef = useRef<HTMLDivElement>(null);
  const tokens = useThemeTokens(viewportRef);
  const [ownStage, setOwnStage] = useState<BuildStage>('finished');
  const stage = stageProp ?? ownStage;
  const setStage = (x: BuildStage) => { setOwnStage(x); onStageChange?.(x); };
  const [view, setView] = useState<View>('perspective');
  const [showDims, setShowDims] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [canRender] = useState(webglAvailable);
  const [onScreen, setOnScreen] = useState(false);
  const cameraApi = useRef<CameraApi | null>(null);
  const anchorRefs = useRef(new Map<string, HTMLElement>());

  const scene = useMemo(() => buildScene(config, geometry), [config, geometry]);
  const materials = useMemo(() => previewMaterials(config), [config]);
  const sel = selected != null ? scene.modules.find((x) => x.index === selected) ?? null : null;
  useEffect(() => { if (selected != null && !sel) setSelected(null); }, [selected, sel]);
  const interactive = controls === 'full';
  const k = stageIndex(stage);
  const hotspotsOn = interactive && k >= stageIndex('equipment');
  useEffect(() => { if (!hotspotsOn) setSelected(null); }, [hotspotsOn]);

  // Turntable only while visible, so an off-screen model costs nothing.
  useEffect(() => {
    if (!autoRotate || !viewportRef.current) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(viewportRef.current);
    return () => io.disconnect();
  }, [autoRotate]);

  // Play: step through the sequence from the footprint, one stage at a time.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const i = stageIndex(stage);
      if (i >= BUILD_STAGES.length - 1) { setPlaying(false); return; }
      setStage(BUILD_STAGES[i + 1]);
    }, 1800);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, stage]);

  // Render → photo: the last step can swap the render for a real SKD project photo. Without one, the render stays.
  const image = photo;
  // Starts on the render of the visitor's own design; the real project photo is one tap away.
  const [finish, setFinish] = useState<'render' | 'image'>('render');
  const showImage = !!image && k === BUILD_STAGES.length - 1 && finish === 'image';

  useEffect(() => { if (showImage) setSelected(null); }, [showImage]);

  const runName = (run: number) => capitalize(st.runNames[RUN_ROLES[config.layout][run]]);
  const dims = showDims ? scene.dimensions.filter((d) => d.kind !== 'module' || d.module === selected) : [];
  const labels = dims.map((d) => ({ id: d.id, at: mid(d.a, d.b), stage: d.stage, text: formatLength(d.valueIn, units), accent: d.kind === 'module' }));
  const hotspots = hotspotsOn && !showImage ? [...scene.modules].sort((a, b) => a.index - b.index).map((x) => ({ id: `hot-${x.index}`, at: x.anchor, stage: 'equipment' as const, module: x })) : [];
  const anchors: Anchor[] = [
    ...labels,
    ...hotspots,
    ...(sel ? [{ id: 'callout', at: sel.anchor, stage: 'equipment' as const }] : []),
  ];
  const setRef = (id: string) => (el: HTMLElement | null) => { if (el) anchorRefs.current.set(id, el); else anchorRefs.current.delete(id); };

  const layoutName = t.home.layouts[config.layout].name;
  const stageName = m.stages[stage].name;
  const frameKey = `${config.layout}|${resetKey}`;

  if (!canRender && fallback) return <>{fallback}</>;
  const canvas = canRender ? (
    <WebGLBoundary fallback={fallback ?? <p className={s.fallback}>{m.unavailable}</p>}>
      <Suspense fallback={<p className={s.fallback}>{m.loading}</p>}>
        <KitchenCanvas scene={scene} stage={stage} view={view} frameKey={frameKey} showDimensions={showDims} blockedRuns={blockedRuns}
          selected={selected} onSelect={hotspotsOn ? setSelected : () => {}} colors={tokens.colors} materials={materials}
          durationMs={tokens.durationMs} reducedMotion={tokens.reducedMotion} dark={tokens.dark} orbit={interactive} autoRotate={!!autoRotate && onScreen && selected == null}
          cameraApi={cameraApi} anchors={anchors} anchorRefs={anchorRefs} />
      </Suspense>
    </WebGLBoundary>
  ) : <p className={s.fallback}>{m.unavailable}</p>;

  const iconButton = (label: string, icon: typeof ZoomIn, onClick: () => void) => (
    <Tooltip content={label}>
      <Button variant="secondary" size="sm" aria-label={label} onClick={onClick}><Icon icon={icon} size="sm" /></Button>
    </Tooltip>
  );

  return (
    <figure className={`${s.figure} ${bare ? s.bare : ''} ${fill ? s.fill : ''} ${className ?? ''}`}>
      <div ref={viewportRef} className={`${s.viewport} ${interactive ? s.viewportInteractive : ''}`} role="group" aria-label={m.label(layoutName, stageName)}
        onKeyDown={(e) => { if (e.key === 'Escape' && selected != null) { setSelected(null); e.stopPropagation(); } }}>
        <div className={s.canvas} role="img" aria-label={m.label(layoutName, stageName)}>{canvas}</div>
        {bare ? null : <div className={s.hud} aria-hidden="true" />}
        <div className={s.anchors} aria-hidden="true">
          {labels.map((l) => (
            <div key={l.id} ref={setRef(l.id)} className={s.anchor}>
              <span className={`${s.label} ${l.accent ? s.labelAccent : ''}`}>{l.text}</span>
            </div>
          ))}
        </div>
        {hotspots.length ? (
          <ul className={s.anchors} aria-label={m.hotspots}>
            {hotspots.map((h) => (
              <li key={h.id} ref={setRef(h.id)} className={s.anchor}>
                <button type="button" className={`${s.hotspot} ${selected === h.module.index ? s.hotspotOn : ''}`}
                  aria-pressed={selected === h.module.index}
                  aria-label={`${st.moduleCodes[h.module.type]} ${st.modules[h.module.type]}, ${runName(h.module.run)}`}
                  onClick={() => setSelected(selected === h.module.index ? null : h.module.index)}>
                  <span className={s.hotspotCode} aria-hidden="true">{st.moduleCodes[h.module.type]}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {sel ? (
          <div ref={setRef('callout')} className={s.anchor}>
            <span className={s.leader} aria-hidden="true" />
            <section className={s.callout} aria-live="polite" aria-label={st.modules[sel.type]}>
              <p className={s.calloutKicker}>{m.fig(k + 1)} · {st.moduleCodes[sel.type]}</p>
              <p className={s.calloutTitle}>{st.modules[sel.type]}</p>
              <dl className={s.details}>
                <div><dt>{m.selected.width}</dt><dd>{formatLength(sel.width, units)}</dd></div>
                <div><dt>{m.selected.run}</dt><dd>{runName(sel.run)}</dd></div>
                <div><dt>{m.selected.needs}</dt><dd>{MODULES[sel.type].utilities.map((u) => m.utilities[u]).join(', ') || m.selected.needsNone}</dd></div>
              </dl>
              <p className={s.calloutNote}>{m.selected.pending}</p>
            </section>
          </div>
        ) : null}
        {image ? (
          <figure className={`${s.photo} ${showImage ? s.photoOn : ''}`} aria-hidden={!showImage}>
            <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 1024px) 60vw, 100vw" width={image.width} height={image.height}
              alt={showImage ? image.alt[locale === 'es' ? 'es' : 'en'] : ''} loading="lazy" />
            <figcaption className={s.photoBadge}>
              {[m.image.projectPhoto, image.place].filter(Boolean).join(' · ')}
            </figcaption>
          </figure>
        ) : null}
        {bare ? null : <><p className={s.fig} aria-hidden="true">
          <span className={s.figNum}>{m.fig(k + 1)}</span> {stageName}
        </p>
        <ol className={s.progress} aria-hidden="true">
          {BUILD_STAGES.map((x, i) => <li key={x} className={i <= k ? s.progressOn : ''} />)}
        </ol></>}
      </div>

      {interactive ? (
        <>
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
          <div className={s.sequence}>
            <div className={s.stages}>
              {/* Studio (fill): three model views, so the only numbered sequence on screen is the studio's own steps.
                  The home story and full controls keep the six build stages. */}
              {fill ? (
                <ToggleButtonGroup label={m.modes.label} size="sm" disallowEmptySelection
                  value={[k === 0 ? 'footprint' : k < BUILD_STAGES.length - 1 ? 'equipment' : 'finished']}
                  onChange={(v) => { if (v[0]) { setPlaying(false); setStage(v[0] as BuildStage); } }}
                  items={MODES.map((x) => ({ id: x, label: m.modes[x] }))} />
              ) : (
                <ToggleButtonGroup label={m.stagesLabel} size="sm" value={[stage]} disallowEmptySelection
                  onChange={(v) => { if (v[0]) { setPlaying(false); setStage(v[0] as BuildStage); } }}
                  items={BUILD_STAGES.map((x, i) => ({ id: x, label: `${String(i + 1).padStart(2, '0')} ${m.stages[x].name}` }))} />
              )}
            </div>
            <Button variant="secondary" size="sm" onClick={() => {
              if (playing) return setPlaying(false);
              setStage('footprint');
              setPlaying(true);
            }}>
              <Icon icon={playing ? Square : Play} size="sm" /> {playing ? m.stop : m.play}
            </Button>
          </div>
          {image && k === BUILD_STAGES.length - 1 ? (
            <ToggleButtonGroup label={m.image.label} size="sm" value={[finish]} disallowEmptySelection
              onChange={(v) => v[0] && setFinish(v[0] as 'render' | 'image')}
              items={[{ id: 'render', label: m.image.render }, { id: 'image', label: m.image.photo }]} />
          ) : null}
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
          <p className={`${s.note} ${s.howTo}`}>{hotspotsOn ? m.howTo : m.howToEarly}</p>
        </>
      ) : null}
      {bare ? null : <figcaption className={s.note}>{fill ? m.disclaimerShort : m.disclaimer}</figcaption>}
    </figure>
  );
}
