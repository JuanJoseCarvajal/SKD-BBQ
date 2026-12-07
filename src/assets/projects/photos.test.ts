import { describe, expect, it } from 'vitest';
import { photoForLayout, type ProjectPhoto } from './photos.ts';

const photo = (o: Partial<ProjectPhoto>): ProjectPhoto => ({ src: '/a.webp', width: 1600, height: 1067, alt: 'a', ...o });

describe('project photos', () => {
  it('only matches a photo SKD tagged with the same layout', () => {
    const list = [photo({ src: '/x.webp' }), photo({ src: '/l.webp', layout: 'l-shaped' })];
    expect(photoForLayout('l-shaped', list)?.src).toBe('/l.webp');
    expect(photoForLayout('u-shaped', list)).toBeNull();
  });
});
