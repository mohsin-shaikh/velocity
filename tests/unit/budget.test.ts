import { expect, test } from 'bun:test';
import { collectAssets, type Manifest } from '../../scripts/budget';

test('counts shared dependencies, styles, and preloads once, even through cycles', () => {
  const manifest: Manifest = {
    entry: { file: 'entry.js', imports: ['shared', 'layout'], css: ['shell.css'] },
    layout: { file: 'layout.js', imports: ['shared'] },
    route: { file: 'route.js', imports: ['shared', 'entry'], css: ['shell.css', 'route.css'] },
    shared: { file: 'shared.js', imports: ['entry'] },
  };
  expect(collectAssets(manifest, ['entry', 'route', 'shared'])).toEqual({
    js: ['entry.js', 'layout.js', 'route.js', 'shared.js'],
    css: ['route.css', 'shell.css'],
  });
});
test('fails closed when a manifest dependency cannot be counted', () => {
  expect(() =>
    collectAssets({ entry: { file: 'entry.js', imports: ['missing'] } }, ['entry']),
  ).toThrow('Manifest entry missing');
});
