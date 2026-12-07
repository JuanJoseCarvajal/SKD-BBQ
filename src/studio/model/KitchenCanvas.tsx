/**
 * WebGL renderer for the kitchen scene (React Three Fiber). It draws only what `buildScene` returns: the same
 * configuration that drives the 2D plan. Loaded lazily, so pages that never show 3D do not download three.js.
 *
 * Nodes and lines: vertices, equipment and utility sources are glowing nodes joined by lines that draw themselves on
 * as the build advances; utility lines carry moving particles. Line-to-render: between "surfaces" and "finished" the
 * lines give way to shaded, environment-lit surfaces.
 */
import { createContext, useContext, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { APPLIANCE_PREVIEW, type PreviewMaterial } from '../../domain/materialPreview.ts';
import {
  COUNTER_HEIGHT, cameraFor, stageIndex, type BuildStage, type KitchenScene, type SceneBox, type SceneNode, type Vec3, type View,
} from '../../domain/scene.ts';
import type { ThemeColors } from './useThemeTokens.ts';

export interface CameraApi { zoom: (factor: number) => void; rotate: (degrees: number) => void; reset: () => void }

/** A DOM element kept over a 3D point (labels, hotspots, callouts). */
export interface Anchor { id: string; at: Vec3; stage: BuildStage }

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
  /** Dark scheme: glows add light. Light scheme: glows are drawn as ink (normal blending), or they would vanish on paper. */
  dark?: boolean;
  /** Drag to orbit and wheel to zoom. Off for the scroll-driven home story. */
  orbit?: boolean;
  /** Slow turntable (home story), paused while the user drags and under reduced motion. */
  autoRotate?: boolean;
  cameraApi: MutableRefObject<CameraApi | null>;
  anchors: Anchor[];
  anchorRefs: MutableRefObject<Map<string, HTMLElement>>;
}

const GlowBlending = createContext<THREE.Blending>(THREE.AdditiveBlending);

/** Shared animation state, read by every element each frame (no React re-render per frame). */
interface Anim { progress: number; target: number; time: number }

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** 0 before the element's stage, 1 once the build has reached it. */
const alphaFor = (a: Anim, stage: BuildStage) => clamp01(a.progress - (stageIndex(stage) - 1));
/** 0 → 1 from "equipment" to "surfaces" (translucent fills appear). */
const surfaceMix = (a: Anim) => clamp01(a.progress - stageIndex('equipment'));
/** 0 → 1 from "surfaces" to "finished" (lines give way to the render). */
const renderMix = (a: Anim) => clamp01(a.progress - stageIndex('surfaces'));

/** Soft round sprite for nodes and their glow, drawn once. */
let dotTexture: THREE.Texture | null = null;
function dot(): THREE.Texture {
  if (dotTexture) return dotTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  dotTexture = new THREE.CanvasTexture(c);
  return dotTexture;
}

// ---------------------------------------------------------------- solids

function Box({ b, anim, colors, fill, selected, blocked, onSelect }: {
  b: SceneBox; anim: MutableRefObject<Anim>; colors: ThemeColors; fill: PreviewMaterial; selected: boolean; blocked: boolean;
  onSelect: (index: number | null) => void;
}) {
  const size = useMemo(() => [0, 1, 2].map((i) => Math.max(0.01, b.max[i] - b.min[i])) as Vec3, [b]);
  const geometry = useMemo(() => new THREE.BoxGeometry(...size), [size]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry]);
  useEffect(() => () => { geometry.dispose(); edges.dispose(); }, [geometry, edges]);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const mesh = useRef<THREE.MeshStandardMaterial>(null);
  const line = useRef<THREE.LineBasicMaterial>(null);
  const ghost = useMemo(() => new THREE.Color(colors.surface), [colors.surface]);
  const solid = useMemo(() => new THREE.Color(fill.color), [fill.color]);
  const grows = b.kind === 'structure' || b.kind === 'corner' || b.kind === 'front' || b.kind === 'appliance';
  const edgeCount = edges.getAttribute('position').count;

  useFrame(() => {
    const a = anim.current;
    const alpha = alphaFor(a, b.stage);
    const mix = renderMix(a);
    if (group.current) {
      group.current.visible = alpha > 0.001;
      group.current.scale.y = grows ? Math.max(0.001, easeOut(alpha)) : 1;
    }
    // Edges draw themselves on, segment by segment.
    edges.setDrawRange(0, Math.ceil((edgeCount * easeOut(alpha)) / 2) * 2);
    if (mesh.current) {
      const opacity = alpha * (0.04 + 0.46 * surfaceMix(a) + 0.5 * mix);
      mesh.current.opacity = opacity;
      mesh.current.transparent = opacity < 0.999;
      mesh.current.depthWrite = opacity > 0.6;
      mesh.current.color.copy(ghost).lerp(solid, mix);
      mesh.current.roughness = 1 - (1 - fill.roughness) * mix;
      mesh.current.metalness = fill.metalness * mix;
      mesh.current.envMapIntensity = 0.15 + 0.45 * mix;
    }
    // Only solid surfaces cast shadows, so the line drawing stays clean.
    if (body.current) body.current.castShadow = mix > 0.5;
    if (line.current) line.current.opacity = alpha * (selected || blocked ? 1 : 1 - 0.8 * mix);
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
        <lineBasicMaterial ref={line} transparent opacity={0}
          color={selected ? colors.accent : blocked ? colors.danger : b.kind === 'countertop' ? colors.line : colors.lineMuted} />
      </lineSegments>
    </group>
  );
}

// ---------------------------------------------------------------- lines

function Polyline({ points, stage, anim, color, dashed, fadeOnRender = 0.7, dash }: {
  points: Vec3[]; stage: BuildStage; anim: MutableRefObject<Anim>; color: string; dashed?: boolean; fadeOnRender?: number;
  dash?: [number, number];
}) {
  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p))), [points]);
  const material = useMemo(() => (dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: dash?.[0] ?? 4, gapSize: dash?.[1] ?? 3, transparent: true, opacity: 0 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 })), [color, dashed, dash]);
  const lineObj = useMemo(() => {
    const l = new THREE.Line(geometry, material);
    if (dashed) l.computeLineDistances();
    l.renderOrder = 3;
    return l;
  }, [geometry, material, dashed]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const n = points.length;
  useFrame(() => {
    const a = anim.current;
    const alpha = alphaFor(a, stage);
    lineObj.visible = alpha > 0.001;
    geometry.setDrawRange(0, Math.max(2, Math.ceil(n * easeOut(alpha))));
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

// ---------------------------------------------------------------- nodes

/** Glowing points for one group of nodes (same kind, stage and color). */
function NodeCloud({ nodes, color, size, glow, anim, pulse, fadeOnRender, reducedMotion }: {
  nodes: SceneNode[]; color: string; size: number; glow: number; anim: MutableRefObject<Anim>; pulse?: boolean;
  fadeOnRender: number; reducedMotion: boolean;
}) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(nodes.flatMap((n) => n.at), 3));
    return g;
  }, [nodes]);
  const core = useMemo(() => new THREE.PointsMaterial({ color, size, map: dot(), transparent: true, depthWrite: false, sizeAttenuation: false, opacity: 0 }), [color, size]);
  const blending = useContext(GlowBlending);
  const halo = useMemo(() => new THREE.PointsMaterial({ color, size: size * glow, map: dot(), transparent: true, depthWrite: false, sizeAttenuation: false,
    blending, opacity: 0 }), [color, size, glow, blending]);
  useEffect(() => () => { geometry.dispose(); core.dispose(); halo.dispose(); }, [geometry, core, halo]);
  const stage = nodes[0]?.stage ?? 'footprint';
  useFrame(() => {
    const a = anim.current;
    const alpha = alphaFor(a, stage) * (1 - fadeOnRender * renderMix(a));
    core.opacity = alpha;
    const beat = pulse && !reducedMotion ? 0.5 + 0.5 * Math.sin(a.time * 2.4) : 0.6;
    halo.opacity = alpha * (0.25 + 0.35 * beat);
    halo.size = size * glow * (pulse && !reducedMotion ? 0.85 + 0.3 * beat : 1);
  });
  return (
    <>
      <points geometry={geometry} material={halo} renderOrder={4} />
      <points geometry={geometry} material={core} renderOrder={5} />
    </>
  );
}

/** Particles that travel along a utility line, from the source to the equipment. */
function Flow({ points, color, anim, reducedMotion }: { points: Vec3[]; color: string; anim: MutableRefObject<Anim>; reducedMotion: boolean }) {
  const COUNT = 3;
  const path = useMemo(() => {
    const v = points.map((p) => new THREE.Vector3(...p));
    const lengths = v.slice(1).map((p, i) => p.distanceTo(v[i]));
    return { v, lengths, total: lengths.reduce((x, y) => x + y, 0) };
  }, [points]);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Array(COUNT * 3).fill(0), 3));
    return g;
  }, []);
  const blending = useContext(GlowBlending);
  const material = useMemo(() => new THREE.PointsMaterial({ color, size: 9, map: dot(), transparent: true, depthWrite: false, sizeAttenuation: false,
    blending, opacity: 0 }), [color, blending]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const a = anim.current;
    material.opacity = alphaFor(a, 'utilities') * (1 - 0.8 * renderMix(a));
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let k = 0; k < COUNT; k++) {
      const t = reducedMotion ? (k + 0.5) / COUNT : ((a.time * 0.35 + k / COUNT) % 1);
      let d = t * path.total;
      let i = 0;
      while (i < path.lengths.length - 1 && d > path.lengths[i]) { d -= path.lengths[i]; i++; }
      tmp.lerpVectors(path.v[i], path.v[i + 1], path.lengths[i] ? Math.min(1, d / path.lengths[i]) : 0);
      pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
    }
    pos.needsUpdate = true;
  });
  return <points geometry={geometry} material={material} renderOrder={6} />;
}

/** A glowing plane that sweeps up while the structure rises. */
function ScanPlane({ scene, color, anim }: { scene: KitchenScene; color: string; anim: MutableRefObject<Anim> }) {
  const { min, max } = scene.bounds;
  const w = max[0] - min[0] + 24;
  const d = max[2] - min[2] + 24;
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const blending = useContext(GlowBlending);
  useFrame(() => {
    const t = alphaFor(anim.current, 'structure');
    const active = t > 0.001 && t < 0.999;
    if (mesh.current) {
      mesh.current.visible = active;
      mesh.current.position.y = easeOut(t) * COUNTER_HEIGHT;
    }
    if (mat.current) mat.current.opacity = 0.16 * Math.sin(Math.PI * t);
  });
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[(min[0] + max[0]) / 2, 0, (min[2] + max[2]) / 2]} renderOrder={1}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial ref={mat} color={color} transparent opacity={0} depthWrite={false} blending={blending} side={THREE.DoubleSide} />
    </mesh>
  );
}

// ---------------------------------------------------------------- camera rig

function Rig({ scene, view, frameKey, durationMs, reducedMotion, autoRotate, cameraApi, anim, anchors, anchorRefs, orbit = true }: Pick<
  KitchenCanvasProps, 'scene' | 'view' | 'frameKey' | 'durationMs' | 'reducedMotion' | 'autoRotate' | 'cameraApi' | 'anchors' | 'anchorRefs' | 'orbit'
> & { anim: MutableRefObject<Anim> }) {
  const { camera, gl, size, invalidate } = useThree();
  const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl]);
  const tween = useRef<{ from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; start: number; ms: number } | null>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const clock = useRef(performance.now());

  // Without orbit (scroll-driven story) the page keeps the touch gestures, so a swipe over the model still scrolls.
  useEffect(() => {
    controls.enableRotate = orbit;
    controls.enableZoom = orbit;
    controls.enablePan = orbit;
    gl.domElement.style.touchAction = orbit ? 'none' : 'pan-y';
  }, [controls, gl, orbit]);

  useEffect(() => {
    controls.enableDamping = !reducedMotion;
    controls.autoRotate = !!autoRotate && !reducedMotion;
    controls.autoRotateSpeed = 0.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // never look from below the floor
    controls.minDistance = 24;
    controls.maxDistance = 2400;
    const onChange = () => invalidate();
    controls.addEventListener('change', onChange);
    return () => { controls.removeEventListener('change', onChange); };
  }, [controls, invalidate, reducedMotion, autoRotate]);
  useEffect(() => () => controls.dispose(), [controls]);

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
    const now = performance.now();
    const dt = Math.min(0.1, (now - clock.current) / 1000);
    clock.current = now;
    const a = anim.current;
    a.time += dt;
    let busy = !reducedMotion; // nodes pulse and utilities flow while motion is allowed
    if (a.progress !== a.target) {
      if (reducedMotion) a.progress = a.target;
      else {
        const step = dt / ((durationMs * 3) / 1000); // about 3× the token duration per stage
        a.progress = a.target > a.progress ? Math.min(a.target, a.progress + step) : Math.max(a.target, a.progress - step);
      }
      busy = true;
    }
    const tw = tween.current;
    if (tw) {
      const t = clamp01((now - tw.start) / tw.ms);
      const k = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(tw.from, tw.to, k);
      controls.target.lerpVectors(tw.tFrom, tw.tTo, k);
      if (t >= 1) tween.current = null;
      busy = true;
    }
    if (controls.update()) busy = true;

    // Keep HTML anchors (labels, hotspots, callouts) over their 3D points: crisp, translatable and accessible.
    for (const l of anchors) {
      const el = anchorRefs.current.get(l.id);
      if (!el) continue;
      v.set(...l.at).project(camera);
      const alpha = v.z > 1 ? 0 : alphaFor(a, l.stage);
      const sx = ((v.x + 1) / 2) * size.width;
      const sy = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate(${sx}px, ${sy}px)`;
      // Which side has room, so callouts open toward the middle of the stage.
      el.dataset.side = `${sy < size.height * 0.45 ? 'below' : 'above'} ${sx > size.width * 0.6 ? 'left' : 'right'}`;
      el.style.opacity = String(alpha);
      el.dataset.visible = alpha > 0.5 ? 'true' : 'false';
    }
    if (busy) invalidate();
  });
  return null;
}

// ---------------------------------------------------------------- canvas

function Floor({ scene, colors }: { scene: KitchenScene; colors: ThemeColors }) {
  const { min, max } = scene.bounds;
  const span = Math.ceil((Math.max(max[0] - min[0], max[2] - min[2]) + 240) / 12) * 12;
  const cx = Math.round((min[0] + max[0]) / 2 / 12) * 12;
  const cz = Math.round((min[2] + max[2]) / 2 / 12) * 12;
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(span, span / 12, colors.grid, colors.grid);
    (g.material as THREE.Material).transparent = true;
    (g.material as THREE.Material).opacity = 0.6;
    return g;
  }, [span, colors.grid]);
  return (
    <group position={[cx, 0, cz]}>
      <primitive object={grid} position={[0, -0.25, 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} receiveShadow>
        <planeGeometry args={[span, span]} />
        <shadowMaterial transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

/** Image-based lighting for the finished render (procedural room, no external files). */
function Environment() {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    invalidate();
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene, invalidate]);
  return null;
}

function SceneContent(p: KitchenCanvasProps) {
  const anim = useRef<Anim>({ progress: stageIndex(p.stage), target: stageIndex(p.stage), time: 0 });
  const { invalidate } = useThree();
  useEffect(() => { anim.current.target = stageIndex(p.stage); invalidate(); }, [p.stage, invalidate]);
  const { colors } = p;
  const fillFor = (b: SceneBox): PreviewMaterial =>
    b.kind === 'countertop' ? p.materials.countertop
      : b.kind === 'appliance' || b.kind === 'basin' || (b.kind === 'front' && b.group !== 'storage') ? APPLIANCE_PREVIEW
        : p.materials.cladding;

  const groups = useMemo(() => {
    const by = (f: (n: SceneNode) => boolean) => p.scene.nodes.filter(f);
    return {
      floor: by((n) => n.kind === 'vertex' && n.stage === 'footprint'),
      top: by((n) => n.kind === 'vertex' && n.stage === 'structure'),
      modules: by((n) => n.kind === 'module'),
      gas: by((n) => n.utility === 'gas'),
      electrical: by((n) => n.utility === 'electrical'),
      water: by((n) => n.utility === 'water'),
    };
  }, [p.scene]);
  const { min, max } = p.scene.bounds;
  const span = Math.max(max[0] - min[0], max[2] - min[2]);

  return (
    <>
      <color attach="background" args={[colors.background]} />
      <fog attach="fog" args={[colors.background, span * 1.6, span * 5]} />
      <Environment />
      <hemisphereLight args={['#ffffff', '#6b645c', 0.3]} />
      <directionalLight position={[220, 420, 320]} intensity={1.25} castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-400} shadow-camera-right={400} shadow-camera-top={400} shadow-camera-bottom={-400} shadow-camera-far={1600}
        shadow-radius={4} />
      <Floor scene={p.scene} colors={colors} />
      <ScanPlane scene={p.scene} color={colors.accent} anim={anim} />
      {p.scene.boxes.map((b) => (
        <Box key={b.id} b={b} anim={anim} colors={colors} fill={fillFor(b)} selected={b.module != null && b.module === p.selected}
          blocked={b.kind === 'structure' && b.run != null && p.blockedRuns.includes(b.run)} onSelect={p.onSelect} />
      ))}
      {p.scene.lines.map((l) => (
        <Polyline key={l.id} points={l.points} stage={l.stage} anim={anim}
          color={l.module != null && l.module === p.selected ? colors.accent : l.kind === 'outline' ? colors.accent : l.kind === 'swing' ? colors.lineMuted : colors.line}
          dashed={l.kind === 'swing'} dash={[3, 3]} fadeOnRender={l.kind === 'outline' ? 0.85 : l.kind === 'swing' ? 0.3 : 0.9} />
      ))}
      {p.scene.utilities.map((u) => (
        <group key={u.id}>
          <Polyline points={u.points} stage={u.stage} anim={anim} color={colors[u.utility]}
            dashed={u.utility !== 'water'} dash={u.utility === 'gas' ? [6, 3] : [2, 2]} fadeOnRender={0.6} />
          <Flow points={u.points} color={colors[u.utility]} anim={anim} reducedMotion={p.reducedMotion} />
        </group>
      ))}
      {p.showDimensions ? p.scene.dimensions.filter((d) => d.kind !== 'module' || d.module === p.selected).map((d) => (
        <Dimension key={d.id} a={d.a} b={d.b} stage={d.stage} anim={anim} color={d.kind === 'module' ? colors.accent : colors.lineMuted} />
      )) : null}
      {groups.floor.length ? <NodeCloud nodes={groups.floor} color={colors.accent} size={6} glow={3} anim={anim} fadeOnRender={1} reducedMotion={p.reducedMotion} /> : null}
      {groups.top.length ? <NodeCloud nodes={groups.top} color={colors.accent} size={5} glow={3} anim={anim} fadeOnRender={1} reducedMotion={p.reducedMotion} /> : null}
      {groups.modules.length ? <NodeCloud nodes={groups.modules} color={colors.accent} size={9} glow={4} anim={anim} pulse fadeOnRender={0.5} reducedMotion={p.reducedMotion} /> : null}
      {(['gas', 'electrical', 'water'] as const).map((u) => groups[u].length
        ? <NodeCloud key={u} nodes={groups[u]} color={colors[u]} size={7} glow={3.5} anim={anim} pulse fadeOnRender={0.8} reducedMotion={p.reducedMotion} /> : null)}
      <Rig {...p} anim={anim} />
    </>
  );
}

export default function KitchenCanvas(p: KitchenCanvasProps) {
  return (
    <Canvas frameloop="demand" shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} camera={{ fov: 38, near: 1, far: 20000, position: [300, 300, 300] }}
      onPointerMissed={() => p.onSelect(null)} gl={{ antialias: true }}>
      <GlowBlending.Provider value={p.dark === false ? THREE.NormalBlending : THREE.AdditiveBlending}>
        <SceneContent {...p} />
      </GlowBlending.Provider>
    </Canvas>
  );
}
