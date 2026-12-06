import { useEffect, useReducer } from 'react';
import { LAYOUT_IDS, FAMILY_IDS, type LayoutId, type FamilyId } from '../domain/catalog.ts';
import { changeLayout, createConfiguration, decodeConfiguration, sanitize, type Configuration } from '../domain/config.ts';

/** Undo/redo history around one configuration (spec §09). Navigating between steps never touches it. */
interface History { past: Configuration[]; present: Configuration; future: Configuration[] }
type Action =
  | { type: 'update'; fn: (c: Configuration) => Configuration }
  | { type: 'undo' } | { type: 'redo' } | { type: 'reset' };

const LIMIT = 50;
const STORAGE_KEY = 'skd.studio.autosave';
const SAVED_KEY = 'skd.studio.saved';

function reducer(h: History, a: Action): History {
  switch (a.type) {
    case 'update': {
      const next = a.fn(h.present);
      if (JSON.stringify(next) === JSON.stringify(h.present)) return h;
      return { past: [...h.past, h.present].slice(-LIMIT), present: next, future: [] };
    }
    case 'undo':
      return h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h;
    case 'redo':
      return h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h;
    case 'reset':
      return { past: [...h.past, h.present].slice(-LIMIT), present: createConfiguration(), future: [] };
  }
}

export type InitialSource = 'link' | 'query' | 'autosave' | 'default';

/** Initial design: a share link wins, then ?layout / ?family from the site, then the autosave, then the default. */
export function initialConfiguration(search: string): { config: Configuration; source: InitialSource } {
  const params = new URLSearchParams(search);
  const shared = params.get('c');
  if (shared) {
    const c = decodeConfiguration(shared);
    if (c) return { config: c, source: 'link' };
  }
  const layout = params.get('layout') as LayoutId | null;
  const family = params.get('family') as FamilyId | null;
  const okLayout = layout && LAYOUT_IDS.includes(layout) ? layout : undefined;
  const okFamily = family && FAMILY_IDS.includes(family) ? family : undefined;
  if (okLayout || okFamily) return { config: createConfiguration({ layout: okLayout, family: okFamily }), source: 'query' };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { config: sanitize(JSON.parse(raw)), source: 'autosave' };
  } catch { /* storage unavailable or corrupt: start fresh */ }
  return { config: createConfiguration(), source: 'default' };
}

export function useStudio(initial: Configuration) {
  const [h, dispatch] = useReducer(reducer, { past: [], present: initial, future: [] });
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(h.present)); } catch { /* autosave is best effort */ }
  }, [h.present]);
  return {
    config: h.present,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
    update: (fn: (c: Configuration) => Configuration) => dispatch({ type: 'update', fn }),
    setLayout: (layout: LayoutId) => dispatch({ type: 'update', fn: (c) => changeLayout(c, layout) }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
    reset: () => dispatch({ type: 'reset' }),
  };
}

/** Explicit save (separate from the autosave), kept on this device until accounts exist (Phase 3). */
export function saveDesign(c: Configuration): boolean {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify({ savedAt: new Date().toISOString(), config: c }));
    return true;
  } catch {
    return false;
  }
}
