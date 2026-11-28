import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

export interface Chunk {
  file: string;
  imports?: string[];
  css?: string[];
}
export type Manifest = Record<string, Chunk>;
export const routeEntries = {
  '/': 'src/routes/index.tsx',
  '/activity': 'src/routes/activity.tsx',
  '/about': 'src/routes/about.tsx',
  '/projects/$projectId': 'src/routes/projects.$projectId.tsx',
};

// Follow static imports only: dynamic features stay outside startup until activated.
// A set for both chunks and files handles shared imports, cycles, and HTML preloads.
export function collectAssets(manifest: Manifest, roots: string[]) {
  const visited = new Set<string>();
  const js = new Set<string>();
  const css = new Set<string>();
  function visit(key: string) {
    if (visited.has(key)) return;
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Manifest entry missing: ${key}`);
    visited.add(key);
    if (chunk.file.endsWith('.js')) js.add(chunk.file);
    if (chunk.file.endsWith('.css')) css.add(chunk.file);
    for (const file of chunk.css ?? []) css.add(file);
    for (const dependency of chunk.imports ?? []) visit(dependency);
  }
  for (const root of roots) visit(root);
  return { js: [...js].sort(), css: [...css].sort() };
}

export async function analyzeBuild(directory = 'dist') {
  const manifest: Manifest = JSON.parse(
    await readFile(join(directory, '.vite/manifest.json'), 'utf8'),
  );
  const html = await readFile(join(directory, 'index.html'), 'utf8');
  const htmlRoots = ['index.html'];
  for (const match of html.matchAll(
    /<(?:script|link)\b[^>]*(?:src|href)="\/?([^"\s]+\.(?:js|css))"[^>]*>/g,
  )) {
    const key = Object.keys(manifest).find((entry) => manifest[entry]?.file === match[1]);
    if (!key) throw new Error(`HTML startup asset missing from manifest: ${match[1]}`);
    htmlRoots.push(key);
  }
  const shell = collectAssets(manifest, htmlRoots);
  const sizes = new Map<string, number>();
  async function total(files: string[]) {
    let bytes = 0;
    for (const file of new Set(files)) {
      if (!sizes.has(file))
        sizes.set(file, brotliCompressSync(await readFile(join(directory, file))).length);
      const size = sizes.get(file);
      if (size === undefined) throw new Error(`Asset size missing: ${file}`);
      bytes += size;
    }
    return bytes;
  }
  const reports = [];
  for (const [route, source] of Object.entries(routeEntries)) {
    const splits = Object.keys(manifest).filter(
      (key) => key === source || key.startsWith(`${source}?tsr-split=`),
    );
    if (!splits.length) throw new Error(`No route chunks found for ${route}`);
    // Include the sampled idle telemetry in the conservative total, even if it starts after first view.
    const assets = collectAssets(manifest, [...htmlRoots, ...splits, 'src/lib/vitals.ts']);
    const routeJs = assets.js.filter(
      (file) => !shell.js.includes(file) && !file.includes('/vitals-'),
    );
    const coldJsBytes = await total(assets.js);
    const routeJsBytes = await total(routeJs);
    const cssBytes = await total(assets.css);
    reports.push({
      route,
      coldJsBytes,
      routeJsBytes,
      cssBytes,
      files: assets,
      pass: coldJsBytes <= 150_000 && routeJsBytes <= 50_000 && cssBytes <= 20_000,
    });
  }
  return {
    directory,
    compression: 'brotli',
    limits: { coldJsBytes: 150_000, routeJsBytes: 50_000, cssBytes: 20_000 },
    routes: reports,
  };
}

if (import.meta.main) {
  const report = await analyzeBuild(process.argv[2] ?? 'dist');
  await mkdir('artifacts', { recursive: true });
  await writeFile(
    `artifacts/budget-${report.directory}.json`,
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.table(
    report.routes.map(({ route, coldJsBytes, routeJsBytes, cssBytes, pass }) => ({
      route,
      'cold JS kB': (coldJsBytes / 1000).toFixed(2),
      'route JS kB': (routeJsBytes / 1000).toFixed(2),
      'CSS kB': (cssBytes / 1000).toFixed(2),
      pass,
    })),
  );
  if (report.routes.some((route) => !route.pass)) process.exitCode = 1;
}
