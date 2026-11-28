# Velocity

A client-rendered project workspace and performance demo built from the supplied architecture brief. It contains 10,000 deterministic fictional projects, a searchable and filterable directory, detail routes, activity, and lazy-loaded overview and project-creation tools. New projects persist on the current device in localStorage.

## Run locally

Node 24 is used to bootstrap the pinned Bun Canary binary without changing the machine's global installation:

```sh
node scripts/bootstrap-bun.mjs
# macOS Apple Silicon (use bun-linux-x64/bin on Linux x64):
export PATH="$PWD/.tools/node_modules/@oven/bun-darwin-aarch64/bin:$PATH"
bun ci
bun run dev
```

The dated npm binary artifact `1.4.4-canary.20261117.1` reports **Bun 1.4.5-canary.1 (67d1f55fb)**. The artifact label and binary version differ upstream; the bootstrap pins the artifact that actually runs the requested Canary version.

## Stack

- Vite 8.3.8 / Rolldown, React and React DOM 19.3.1, React Compiler 1.0.0, strict TypeScript 7.0.2.
- TanStack Redact 0.3.1 is the default browser renderer. Standard React imports are retained.
- TanStack Router 1.170.46 with router-plugin 1.169.0, generated file routes, and automatic component splitting.
- TanStack Query 5.108.2 with one shared QueryClient and one queryOptions definition per resource.
- StyleX 0.19.2 with CSS extraction and runtimeInjection disabled.

Vite plugins run in this order: Router, StyleX, React, Babel/React Compiler, Redact. Route loaders await `queryClient.query(options)` while route components download; components read the same cache using `useSuspenseQuery`. Secondary activity has its own Suspense boundary. Navigation preloads on intent with a 50 ms delay and a preload stale time of zero. The About link disables preloading. Editor and chart imports warm on hover, focus, and touch, and mount only on activation.

The app filters the full 10,000-project dataset and renders 24 rows per page, bounding the work in each synchronous rendering pass. There are no startup images or remote fonts; the text LCP uses system fonts. The dataset fetch is discoverable in the HTML preload.

## Validate

```sh
bun ci
bun lint
bun fmt --check
bun check
bun test
bun run build
bun run build:react
bun run test:e2e
BUILD_DIR=dist-react bun run test:e2e
bun run doctor
bun run measure
```

Local Playwright uses installed Google Chrome. CI installs Playwright Chromium. The browser suite runs desktop and mobile checks for cold entry, realistic filtering, sorting/pagination, direct links, cached navigation, a portal-based native modal, persistence, cold taps, chart activation, missing pages, and failed-request recovery.

`bun run build` enforces decimal Brotli limits on every route: 150 kB cold-entry JavaScript, 50 kB incremental route startup JavaScript, and 20 kB first-view CSS. The checker traverses the Vite manifest, HTML scripts/preloads/stylesheets, and each route's static imports, counting each asset once. It includes all emitted StyleX CSS and conservatively includes the sampled idle telemetry. Dynamic editor/chart modules are excluded until activated. Nested layouts added in future must be added to the startup roots in `scripts/budget.ts`.

`bun run measure` runs both production builds against identical data and source, saves a source fingerprint, captures browser network asset sets for all four routes, checks them against the manifest, and produces `artifacts/renderer-comparison.json`. It saves Playwright journey traces locally. The lab uses 4× CPU slowdown and a 40 ms/1.6 MB/s network. Its input-to-next-frame measure is a responsiveness proxy, not field INP. Run it on a quiet machine; sequential batches can have thermal/order noise. The renderer gate requires faster median cold entry and retained input/navigation baselines, with fixed allowances for frame noise. Review functional checks before releasing.

To investigate one slow interaction with the pinned React Doctor CLI:

```sh
bun run preview
bun run react-doctor scan http://127.0.0.1:4173 --trace-out artifacts/interaction.json.gz
```

## Renderer switch

```sh
# Default Redact build:
bun run build
# React DOM fallback build in dist-react/:
bun run build:react
# React DOM build in dist/ for publication if the comparison gate fails:
RENDERER=react-dom bun run build
```

## Field measurements

Ten percent of page visits load `web-vitals/attribution` on idle. Metrics dispatch a `velocity:vital` browser event. Set `VITE_VITALS_ENDPOINT` to an endpoint you control to collect sampled beacons, and `VITE_VITALS_SAMPLE_RATE` to adjust the sampling rate. No external collection endpoint is enabled by default. Set `GITHUB_SHA` when building to label the release; otherwise it is `local`. LCP and CLS are labelled by entry route; INP uses the route active at the interaction. Reports contain metric subparts and element selectors, not form values.

Field targets are p75 LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Fully cached navigation targets ≤ 200 ms. Lab samples cannot establish field percentiles; production traffic and a collection endpoint are required.

## Hosting

The private Sites deployment uses the static output in `dist/`, configured in `.openai/hosting.json`. Development dependencies, local binaries, browser traces, and React DOM comparison output are excluded from deployment.
