/**
 * WebGL renderer for the kitchen scene (React Three Fiber). It draws only what `buildScene` returns: the same
 * configuration that drives the 2D plan. Loaded lazily, so pages that never show 3D do not download three.js.
 *
 * Line-to-render: `progress` moves toward the selected build stage. Each element fades and grows in at its stage;
 * lines give way to shaded surfaces between the "surfaces" and "finished" stages.
 */
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { APPLIANCE_PREVIEW, type PreviewMaterial } from '../../domain/materialPreview.ts';
import { cameraFor, stageIndex, type BuildStage, type KitchenScene, type SceneBox, type Vec3, type View } from '../../domain/scene.ts';
import type { ThemeColors } from './useThemeTokens.ts';

export interface CameraApi { zoom: (factor: number) => void; rotate: (degrees: number) => void; reset: () => void }

export interface LabelAnchor { id: string; at: Vec3; stage: BuildStage }

export interface KitchenCanvasProps {
  scene: KitchenScene;
  stage: BuildStage;
  view: View;
  /** Changes when the camera should re-frame (layout change, reset). */
  frameKey: string;
  showDimensions: boolean;
  /** Runs with a blocking finding, drawn in the danger color (same as the 2D plan). */
  blockedRuns: number[];
  selected: number | null;
  onSelect: (index: number | null) => void;
  colors: ThemeColors;
  materials: { countertop: PreviewMaterial; cladding: PreviewMaterial };
  durationMs: number;
  reducedMotion: boolean;
  cameraApi: MutableRefObject<CameraApi | null>;
  labels: LabelAnchor[];
  labelRefs: MutableRefObject<Map<string, HTMLElement>>;
  /** Called once the first frame is drawn. */
  onReady?: () => void;
}

/** Shared animation state, read by every element each frame (no React re-render per frame). */
interface Anim { progress: number; target: number }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** 0 before the element's stage, 1 once the build has reached it. */
const alphaFor = (a: Anim, stage: BuildStage) => clamp01(a.progress - (stageIndex(stage) - 1));
/** 0 → 1 from "equipment" to "surfaces" (translucent fills appear). */
const surfaceMix = (a: Anim) => clamp01(a.progress - stageIndex('equipment'));
/** 0 → 1 from "surfaces" to "finished" (lines give way to the render). */
const renderMix = (a: Anim) => clamp01(a.progress - stageIndex('surfaces'));

function lineGeometry(points: Vec3[]) {
  const g = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)));
  return g;
}

// ---------------------------------------------------------------- elements

function Box({ b, anim, colors, fill, selected, blocked, onSelect }: {
  b: SceneBox; anim: MutableRefObject<Anim>; colors: ThemeColors; fill: PreviewMaterial; selected: boolean; blocked: boolean;
  onSelect: (index: number | null) => void;
}) {
  const size = useMemo(() => [0, 1, 2].map((i) => Math.max(0.01, b.max[i] - b.min[i])) as Vec3, [b]);
  const geometry = useMemo(() => new THREE.BoxGeometry(...size), [size]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry]);
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.MeshStandardMaterial>(null);
  const body = useRef<THREE.Mesh>(null);
  const line = useRef<THREE.LineBasicMaterial>(null);
  const ghost = useMemo(() => new THREE.Color(colors.surface), [colors.surface]);
  const solid = useMemo(() => new THREE.Color(fill.color), [fill.color]);
  const grows = b.kind === 'structure' || b.kind === 'corner' || b.kind === 'front' || b.kind === 'appliance';

  useFrame(() => {
    const a = anim.current;
    const alpha = alphaFor(a, b.stage);
    const mix = renderMix(a);
    if (group.current) {
      group.current.visible = alpha > 0.001;
      group.current.scale.y = grows ? Math.max(0.001, easeOut(alpha)) : 1;
    }
    if (mesh.current) {
      const opacity = alpha * (0.025 + 0.475 * surfaceMix(a) + 0.5 * mix);
      mesh.current.opacity = opacity;
      mesh.current.transparent = opacity < 0.999;
      mesh.current.depthWrite = opacity > 0.6;
      mesh.current.color.copy(ghost).lerp(solid, mix);
      mesh.current.roughness = 1 - (1 - fill.roughness) * mix;
      mesh.current.metalness = fill.metalness * mix;
    }
    // Only solid surfaces cast shadows, so the line drawing stays clean.
    if (body.current) body.current.castShadow = mix > 0.5;
    if (line.current) line.current.opacity = alpha * (selected || blocked ? 1 : 1 - 0.78 * mix);
  });

  const pickable = b.module != null;
  const onClick = pickable ? (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect(b.module!); } : undefined;
  // Grow from the floor: the group sits at the base, the mesh is offset up by half its height.
  return (
    <group ref={group} position={[(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2]}>
      <mesh ref={body} geometry={geometry} position={[0, size[1] / 2, 0]} receiveShadow onClick={onClick}
        onPointerOver={pickable ? () => { document.body.style.cursor = 'pointer'; } : undefined}
        onPointerOut={pickable ? () => { document.body.style.cursor = ''; } : undefined}>
        <meshStandardMaterial ref={mesh} transparent opacity={0} color={colors.surface} />
      </mesh>
      <lineSegments geometry={edges} position={[0, size[1] / 2, 0]} renderOrder={2}>
        <lineBasicMaterial ref={line} transparent opacity={0} color={selected ? colors.accent : blocked ? colors.danger : colors.line} />
      </lineSegments>
    </group>
  );
}

function Polyline({ points, stage, anim, color, dashed, fadeOnRender = 0.7, dash }: {
  points: Vec3[]; stage: BuildStage; anim: MutableRefObject<Anim>; color: string; dashed?: boolean; fadeOnRender?: number;
  dash?: [number, number];
}) {
  const geometry = useMemo(() => lineGeometry(points), [points]);
  const material = useMemo(() => {
    const m = dashed
      ? new THREE.LineDashedMaterial({ color, dashSize: dash?.[0] ?? 4, gapSize: dash?.[1] ?? 3, transparent: true, opacity: 0 })
      : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
    return m;
  }, [color, dashed, dash]);
  const lineObj = useMemo(() => {
    const l = new THREE.Line(geometry, material);
    if (dashed) l.computeLineDistances();
    l.renderOrder = 3;
    return l;
  }, [geometry, material, dashed]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame(() => {
    const a = anim.current;
    const alpha = alphaFor(a, stage);
    lineObj.visible = alpha > 0.001;
    material.opacity = alpha * (1 - fadeOnRender * renderMix(a));
  });
  return <primitive object={lineObj} />;
}

function Dimension({ a, b, color, anim, stage }: { a: Vec3; b: Vec3; color: string; anim: MutableRefObject<Anim>; stage: BuildStage }) {
  // Ticks: short marks across the line, vertical for horizontal lines and horizontal for vertical ones.
  const segments = useMemo(() => {
    const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const across = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const t = across.multiplyScalar(2.5);
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    return [
      [a, b],
      [A.clone().sub(t).toArray(), A.clone().add(t).toArray()],
      [B.clone().sub(t).toArray(), B.clone().add(t).toArray()],
    ] as Vec3[][];
  }, [a, b]);
  return <>{segments.map((pts, i) => <Polyline key={i} points={pts} stage={stage} anim={anim} color={color} fadeOnRender={0} />)}</>;
}

// ---------------------------------------------------------------- camera rig

function Rig({ scene, view, frameKey, durationMs, reducedMotion, cameraApi, anim, labels, labelRefs, onReady }: Pick<
  KitchenCanvasProps, 'scene' | 'view' | 'frameKey' | 'durationMs' | 'reducedMotion' | 'cameraApi' | 'labels' | 'labelRefs' | 'onReady'
> & { anim: MutableRefObject<Anim> }) {
  const { camera, gl, size, invalidate } = useThree();
  const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl]);
  const tween = useRef<{ from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; start: number; ms: number } | null>(null);
  const ready = useRef(false);
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    controls.enableDamping = !reducedMotion;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // never look from below the floor
    controls.minDistance = 24;
    controls.maxDistance = 2400;
    const onChange = () => invalidate();
    controls.addEventListener('change', onChange);
    return () => { controls.removeEventListener('change', onChange); controls.dispose(); };
  }, [controls, invalidate, reducedMotion]);

  const goTo = (position: Vec3, target: Vec3, animate: boolean) => {
    const to = new THREE.Vector3(...position);
    const tTo = new THREE.Vector3(...target);
    if (!animate || reducedMotion) {
      camera.position.copy(to);
      controls.target.copy(tTo);
      controls.update();
      tween.current = null;
    } else {
      tween.current = { from: camera.position.clone(), to, tFrom: controls.target.clone(), tTo, start: performance.now(), ms: durationMs * 2.5 };
    }
    invalidate();
  };

  // Frame the kitchen when the view, layout or reset changes.
  const first = useRef(true);
  useEffect(() => {
    const pose = cameraFor(view, scene.bounds, size.width / Math.max(1, size.height));
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = pose.fov;
    cam.near = 1;
    cam.far = 20000;
    cam.updateProjectionMatrix();
    goTo(pose.position, pose.target, !first.current);
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, frameKey]);

  cameraApi.current = {
    zoom: (factor) => {
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      const len = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance);
      goTo(controls.target.clone().add(offset.setLength(len)).toArray() as Vec3, controls.target.toArray() as Vec3, true);
    },
    rotate: (deg) => {
      const offset = camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), (deg * Math.PI) / 180);
      goTo(controls.target.clone().add(offset).toArray() as Vec3, controls.target.toArray() as Vec3, true);
    },
    reset: () => {
      const pose = cameraFor(view, scene.bounds, size.width / Math.max(1, size.height));
      goTo(pose.position, pose.target, true);
    },
  };

  useFrame(() => {
    let busy = false;
    const a = anim.current;
    if (a.progress !== a.target) {
      if (reducedMotion) a.progress = a.target;
      else {
        const step = 1 / Math.max(8, (durationMs * 3) / 16.7); // about 3× the token duration per stage
        a.progress = a.target > a.progress ? Math.min(a.target, a.progress + step) : Math.max(a.target, a.progress - step);
      }
      busy = true;
    }
    const tw = tween.current;
    if (tw) {
      const t = clamp01((performance.now() - tw.start) / tw.ms);
      const k = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(tw.from, tw.to, k);
      controls.target.lerpVectors(tw.tFrom, tw.tTo, k);
      if (t >= 1) tween.current = null;
      busy = true;
    }
    if (controls.update()) busy = true;

    // Project label anchors to the overlay (HTML labels stay crisp, translatable and readable by screen readers).
    for (const l of labels) {
      const el = labelRefs.current.get(l.id);
      if (!el) continue;
      v.set(...l.at).project(camera);
      const alpha = alphaFor(a, l.stage);
      const behind = v.z > 1;
      el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`;
      el.style.opacity = behind ? '0' : String(alpha);
    }
    if (busy) invalidate();
    if (!ready.current) { ready.current = true; onReady?.(); }
  });
  return null;
}

// ---------------------------------------------------------------- canvas

function Floor({ scene, colors }: { scene: KitchenScene; colors: ThemeColors }) {
  const { min, max } = scene.bounds;
  const span = Math.ceil((Math.max(max[0] - min[0], max[2] - min[2]) + 120) / 12) * 12;
  const cx = Math.round((min[0] + max[0]) / 2 / 12) * 12;
  const cz = Math.round((min[2] + max[2]) / 2 / 12) * 12;
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(span, span / 12, colors.grid, colors.grid);
    (g.material as THREE.Material).transparent = true;
    (g.material as THREE.Material).opacity = 0.55;
    return g;
  }, [span, colors.grid, colors.gridStrong]);
  return (
    <group position={[cx, 0, cz]}>
      <primitive object={grid} position={[0, -0.25, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} receiveShadow>
        <planeGeometry args={[span, span]} />
        <shadowMaterial transparent opacity={0.18} />
      </mesh>
    </group>
  );
}

function SceneContent(p: KitchenCanvasProps) {
  const anim = useRef<Anim>({ progress: stageIndex(p.stage), target: stageIndex(p.stage) });
  const { invalidate } = useThree();
  useEffect(() => { anim.current.target = stageIndex(p.stage); invalidate(); }, [p.stage, invalidate]);
  const { colors } = p;
  const fillFor = (b: SceneBox): PreviewMaterial =>
    b.kind === 'countertop' ? p.materials.countertop
      : b.kind === 'appliance' || b.kind === 'basin' || (b.kind === 'front' && b.group !== 'storage') ? APPLIANCE_PREVIEW
        : p.materials.cladding;

  return (
    <>
      <color attach="background" args={[colors.background]} />
      <hemisphereLight args={['#ffffff', '#8a8278', 1.1]} />
      <directionalLight position={[220, 420, 320]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-400} shadow-camera-right={400} shadow-camera-top={400} shadow-camera-bottom={-400} shadow-camera-far={1600} />
      <Floor scene={p.scene} colors={colors} />
      {p.scene.boxes.map((b) => (
        <Box key={b.id} b={b} anim={anim} colors={colors} fill={fillFor(b)} selected={b.module != null && b.module === p.selected}
          blocked={b.kind === 'structure' && b.run != null && p.blockedRuns.includes(b.run)} onSelect={p.onSelect} />
      ))}
      {p.scene.lines.map((l) => (
        <Polyline key={l.id} points={l.points} stage={l.stage} anim={anim}
          color={l.module != null && l.module === p.selected ? colors.accent : l.kind === 'swing' ? colors.lineMuted : colors.line}
          dashed={l.kind === 'swing'} dash={[3, 3]} fadeOnRender={l.kind === 'outline' || l.kind === 'swing' ? 0.3 : 0.85} />
      ))}
      {p.scene.utilities.map((u) => (
        <Polyline key={u.id} points={u.points} stage={u.stage} anim={anim} color={colors[u.utility]}
          dashed={u.utility !== 'water'} dash={u.utility === 'gas' ? [6, 3] : [2, 2]} fadeOnRender={0.6} />
      ))}
      {p.showDimensions ? p.scene.dimensions.filter((d) => d.kind !== 'module' || d.module === p.selected).map((d) => (
        <Dimension key={d.id} a={d.a} b={d.b} stage={d.stage} anim={anim} color={d.kind === 'module' ? colors.accent : colors.lineMuted} />
      )) : null}
      <Rig {...p} anim={anim} />
    </>
  );
}

export default function KitchenCanvas(p: KitchenCanvasProps) {
  return (
    <Canvas frameloop="demand" shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} camera={{ fov: 38, near: 1, far: 20000, position: [300, 300, 300] }}
      onPointerMissed={() => p.onSelect(null)} gl={{ antialias: true, preserveDrawingBuffer: false }}>
      <SceneContent {...p} />
    </Canvas>
  );
}
