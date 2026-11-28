import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { analyzeBuild, routeEntries } from './budget';

const runs = Number(process.env.MEASURE_RUNS ?? 9);
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const results = [];
const servers: ReturnType<typeof Bun.spawn>[] = [];
await mkdir('artifacts', { recursive: true });

async function sourceFingerprint() {
  const hash = createHash('sha256');
  for (const directory of ['src', 'public', 'scripts']) {
    const files = (await readdir(directory, { recursive: true })).sort();
    for (const name of files) {
      const path = join(directory, name);
      const file = Bun.file(path);
      if ((await stat(path)).isFile())
        hash.update(path).update(new Uint8Array(await file.arrayBuffer()));
    }
  }
  for (const path of ['package.json', 'bun.lock', 'vite.config.ts', 'index.html'])
    hash.update(await readFile(path));
  return hash.digest('hex');
}

try {
  for (const [index, directory] of ['dist', 'dist-react'].entries()) {
    const port = 4173 + index;
    const origin = `http://127.0.0.1:${port}`;
    servers.push(
      Bun.spawn(
        [
          'node',
          'node_modules/vite/bin/vite.js',
          'preview',
          '--host',
          '127.0.0.1',
          '--port',
          String(port),
          '--strictPort',
          '--outDir',
          directory,
        ],
        { stdout: 'ignore', stderr: 'inherit' },
      ),
    );
    for (let attempt = 0; attempt < 50; attempt++) {
      try {
        if ((await fetch(origin)).ok) break;
      } catch {
        /* Wait for the owned server. */
      }
      await Bun.sleep(100);
      if (attempt === 49) throw new Error(`Preview did not start: ${directory}`);
    }
    const budget = await analyzeBuild(directory);
    const samples = [];
    const coldRoutes = [];
    for (let run = 0; run < runs; run++) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.setCacheDisabled', { cacheDisabled: true });
      await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await session.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 40,
        downloadThroughput: 1_600_000,
        uploadThroughput: 750_000,
      });
      if (run === 0) await context.tracing.start({ screenshots: true, snapshots: true });
      await page.addInitScript(() => {
        const lab = window as unknown as {
          lab: { usable: number; inputs: number[]; lcp: number; cls: number };
        };
        lab.lab = { usable: 0, inputs: [], lcp: 0, cls: 0 };
        const observer = new MutationObserver(() => {
          if (document.querySelector('[data-testid="project-row"]')) {
            observer.disconnect();
            requestAnimationFrame(() => {
              lab.lab.usable = performance.now();
            });
          }
        });
        observer.observe(document, { childList: true, subtree: true });
        document.addEventListener(
          'input',
          (event) => {
            if (
              (event.target as HTMLInputElement).getAttribute('aria-label') === 'Search projects'
            ) {
              const start = performance.now();
              requestAnimationFrame(() => lab.lab.inputs.push(performance.now() - start));
            }
          },
          true,
        );
        new PerformanceObserver((list) => {
          lab.lab.lcp = list.getEntries().at(-1)?.startTime ?? 0;
        }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
            if (!shift.hadRecentInput) lab.lab.cls += shift.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(origin);
      await page.waitForFunction(
        () => (window as unknown as { lab: { usable: number } }).lab.usable > 0,
      );
      const cold = await page.evaluate(
        () => (window as unknown as { lab: { usable: number } }).lab.usable,
      );
      await session.send('Network.setCacheDisabled', { cacheDisabled: false });
      // Load both destinations once before measuring a fully cached navigation.
      await page.getByRole('link', { name: 'Brand refresh', exact: true }).click();
      await page.getByRole('heading', { name: 'Brand refresh', exact: true }).waitFor();
      await page.getByRole('link', { name: '← All projects' }).click();
      await page.getByRole('textbox', { name: 'Search projects' }).waitFor();
      const cachedNavigation = await page.evaluate(
        () =>
          new Promise<number>((resolve, reject) => {
            const start = performance.now();
            const timer = setTimeout(() => {
              observer.disconnect();
              reject(new Error('Navigation did not complete'));
            }, 5000);
            const observer = new MutationObserver(() => {
              if (document.querySelector('h1')?.textContent === 'Brand refresh') {
                observer.disconnect();
                clearTimeout(timer);
                requestAnimationFrame(() => resolve(performance.now() - start));
              }
            });
            observer.observe(document.body, { childList: true, subtree: true });
            (document.querySelector('a[href="/projects/project-1"]') as HTMLAnchorElement).click();
          }),
      );
      await page.getByRole('link', { name: '← All projects' }).click();
      const search = page.getByRole('textbox', { name: 'Search projects' });
      await search.pressSequentially('brand refresh', { delay: 40 });
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="result-count"]')?.textContent === '834 projects',
      );
      const metrics = await page.evaluate(
        () => (window as unknown as { lab: { inputs: number[]; lcp: number; cls: number } }).lab,
      );
      samples.push({
        coldUsableMs: cold,
        cachedNavigationMs: cachedNavigation,
        inputFrameMs: metrics.inputs,
        lcpMs: metrics.lcp,
        cls: metrics.cls,
      });
      if (run === 0) await context.tracing.stop({ path: `artifacts/${directory}-journey.zip` });
      await context.close();
    }
    // Verify manifest budgets against the assets actually requested on every cold route.
    for (const template of Object.keys(routeEntries)) {
      const route = template.replace('$projectId', 'project-1');
      const context = await browser.newContext();
      const page = await context.newPage();
      const fetched = new Set<string>();
      page.on('request', (request) => {
        const path = new URL(request.url()).pathname.slice(1);
        if (/\.(?:js|css)$/.test(path)) fetched.add(path);
      });
      await page.goto(`${origin}${route}`);
      await page.waitForLoadState('networkidle');
      const js = [...fetched].filter((file) => file.endsWith('.js'));
      const css = [...fetched].filter((file) => file.endsWith('.css'));
      const size = async (files: string[]) =>
        (
          await Promise.all(
            files.map(
              async (file) => brotliCompressSync(await readFile(join(directory, file))).length,
            ),
          )
        ).reduce((a, b) => a + b, 0);
      const jsBytes = await size(js);
      const cssBytes = await size(css);
      const declared = budget.routes.find((item) => item.route === template);
      if (!declared) throw new Error(`Missing route budget: ${template}`);
      if (
        js.some((file) => !declared.files.js.includes(file)) ||
        css.some((file) => !declared.files.css.includes(file))
      )
        throw new Error(`Uncounted startup asset on ${route}`);
      if (jsBytes > 150_000 || cssBytes > 20_000)
        throw new Error(`Observed cold budget exceeded on ${route}`);
      coldRoutes.push({ route, jsBytes, cssBytes, js, css });
      await context.close();
    }
    const percentile = (values: number[], fraction: number) =>
      values.toSorted((a, b) => a - b)[Math.max(0, Math.ceil(values.length * fraction) - 1)] ?? 0;
    results.push({
      renderer: index === 0 ? 'Redact' : 'React DOM',
      budget,
      coldRoutes,
      samples,
      summary: {
        medianColdUsableMs: percentile(
          samples.map((item) => item.coldUsableMs),
          0.5,
        ),
        p75ColdUsableMs: percentile(
          samples.map((item) => item.coldUsableMs),
          0.75,
        ),
        p75CachedNavigationMs: percentile(
          samples.map((item) => item.cachedNavigationMs),
          0.75,
        ),
        p75InputFrameMs: percentile(
          samples.flatMap((item) => item.inputFrameMs),
          0.75,
        ),
        p75LcpMs: percentile(
          samples.map((item) => item.lcpMs),
          0.75,
        ),
        maxCls: Math.max(...samples.map((item) => item.cls)),
      },
    });
    servers[index]?.kill();
  }
  const redact = results[0]?.summary;
  const react = results[1]?.summary;
  if (!redact || !react) throw new Error('Both renderer results are required.');
  // Allow 8 ms of frame scheduling noise for input and 20 ms for navigation, while
  // also enforcing the absolute 200 ms interaction target. Functional tests run separately.
  const decision =
    redact.medianColdUsableMs < react.medianColdUsableMs &&
    redact.p75InputFrameMs <= Math.min(200, react.p75InputFrameMs + 8) &&
    redact.p75CachedNavigationMs <= Math.min(200, react.p75CachedNavigationMs + 20)
      ? 'Redact'
      : 'React DOM';
  const report = {
    sourceFingerprint: await sourceFingerprint(),
    browser: await browser.version(),
    runs,
    conditions:
      'Desktop Chrome, 1440x1000, 4x CPU slowdown, 40 ms network latency, 1.6 MB/s download; fresh context per cold sample; 10,000 projects, 24 visible rows. Input event to next animation frame is a lab proxy, not field INP. Sequential renderer batches can contain thermal/order noise.',
    decision,
    results,
  };
  await writeFile('artifacts/renderer-comparison.json', `${JSON.stringify(report, null, 2)}\n`);
  console.table(results.map((result) => ({ renderer: result.renderer, ...result.summary })));
  console.log(`Renderer gate: ${decision}. Report: artifacts/renderer-comparison.json`);
} finally {
  await browser.close();
  for (const server of servers) server.kill();
}
