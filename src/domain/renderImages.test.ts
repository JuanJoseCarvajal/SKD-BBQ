import { describe, expect, it } from 'vitest';
import { imageFor, type RenderImage } from './renderImages.ts';

const img = (o: Partial<RenderImage>): RenderImage => ({
  id: 'x', kind: 'project-photo', src: '/x.jpg', alt: { en: 'x', es: 'x' }, layout: 'l-shaped', credit: 'SKD', rightsVerified: true, ...o,
});

describe('render images', () => {
  it('never shows a project photo without verified rights', () => {
    expect(imageFor('l-shaped', null, [img({ rightsVerified: false })])).toBeNull();
  });
  it('prefers the same family, then real photos over conceptual images', () => {
    const list = [img({ id: 'c', kind: 'conceptual', rightsVerified: false, family: 'signature' }), img({ id: 'p' }), img({ id: 'pf', family: 'signature' })];
    expect(imageFor('l-shaped', 'signature', list)?.id).toBe('pf');
    expect(imageFor('l-shaped', null, list)?.id).toBe('p');
  });
  it('matches the layout only', () => {
    expect(imageFor('u-shaped', null, [img({})])).toBeNull();
  });
});
