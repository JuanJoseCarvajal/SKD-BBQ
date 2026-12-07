import { describe, expect, it } from 'vitest';
import { BUILD_STAGES } from '../../domain/scene.ts';
import { PROJECT_PHOTOS, photoForLayout, photoForStage, type ProjectPhoto } from './photos.ts';

const photo = (o: Partial<ProjectPhoto>): ProjectPhoto => ({ id: 'a', src: '/a.webp', width: 1600, height: 1067, alt: { en: 'a', es: 'a' }, stage: 'finished', ...o });

const FILES = new Set(Object.keys(import.meta.glob('/public/projects/*.webp')).map((k) => k.replace('/public/', '')));

describe('project photos', () => {
  it('only matches a finished photo tagged with the same layout', () => {
    const list = [photo({ id: 'x' }), photo({ id: 'f', layout: 'l-shaped', stage: 'structure' }), photo({ id: 'l', layout: 'l-shaped' })];
    expect(photoForLayout('l-shaped', list)?.id).toBe('l');
    expect(photoForLayout('u-shaped', list)).toBeNull();
  });

  it('every photo has its files, both alt texts and a known stage', () => {
    expect(FILES.size).toBeGreaterThan(0);
    for (const p of PROJECT_PHOTOS) {
      const files = [p.src, ...(p.srcSet ?? '').split(',').map((c) => c.trim().split(' ')[0]).filter(Boolean)];
      for (const f of files) expect(FILES.has(f.replace(/^.*projects\//, 'projects/')), f).toBe(true);
      expect(p.alt.en.length).toBeGreaterThan(20);
      expect(p.alt.es.length).toBeGreaterThan(20);
      expect(BUILD_STAGES).toContain(p.stage);
    }
  });

  it('the line-to-kitchen story has a real photo for every built stage after the footprint', () => {
    for (const st of BUILD_STAGES.slice(1)) expect(photoForStage(st), st).not.toBeNull();
  });
});
