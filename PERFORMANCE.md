# Measured results

Measured November 28, 2026. Both renderer builds use the same application source and deterministic 10,000-project dataset. The final run contains 9 fresh-context samples per renderer. The source fingerprint is recorded in [the raw report](artifacts/renderer-comparison.json).

| Measure | React DOM baseline | Redact |
| --- | ---: | ---: |
| Median cold usable content | 446.9 ms | 352.2 ms |
| p75 cold usable content | 471.6 ms | 364.5 ms |
| p75 cached navigation | 9.7 ms | 22.6 ms |
| p75 input → next frame | 13.4 ms | 15.4 ms |
| p75 lab LCP | 608.0 ms | 508.0 ms |
| Maximum lab CLS | 0 | 0 |
| Home cold-entry JavaScript, Brotli | 107.6 kB | 70.0 kB |
| First-view CSS, Brotli | 3.4 kB | 3.4 kB |

Redact improves median cold entry by 21.2% in this run and reduces the conservative cold JavaScript budget by about 35%. Cached navigation is slower by roughly 13 ms; filtering differs by 2 ms. Both remain below the absolute interaction target and within the documented lab gate's 20 ms navigation / 8 ms input noise allowances. These allowances are explicit engineering tolerances, not proof of statistical equivalence. Redact remains the default, and the React DOM build switch is retained.

## Conditions and limits

Desktop Chrome, 1440x1000, 4x CPU slowdown, 40 ms network latency, 1.6 MB/s download; fresh context per cold sample; 10,000 projects, 24 visible rows. Input event to next animation frame is a lab proxy, not field INP. Sequential renderer batches can contain thermal/order noise.

The Vite preview server supplies the local assets. These figures are local lab results, not production field percentiles. Input-to-next-frame is a proxy rather than INP; real INP requires collected visits. LCP/CLS targets cannot be certified from these lab runs. Both renderer batches use the same source state; this was a new workspace with no pre-existing commit or application baseline.

## Verification

- Passed: bun ci, bun lint, bun fmt --check, bun check, bun test (4 unit checks), bun run build, bun run build:react.
- Passed: 28 Playwright checks across desktop/mobile and both renderers, including filtering, sorting, pagination, direct links, cached navigation, cold activation, native modal/portal behavior, local persistence, keyboard intent, nonblocking secondary Suspense, missing pages, and request recovery.
- Passed: per-route manifest budgets and observed cold browser JS/CSS asset coverage for all four routes. Shared imports and HTML preloads are counted once. CSS includes StyleX's actual extracted output. The cold budget conservatively includes sampled idle telemetry.
- React Doctor 0.9.23: no local static findings after splitting the original oversized component; the remote score API was unavailable.
- React Doctor runtime trace was saved to artifacts/interaction.json.gz, but did not detect Redact as a React renderer. Chrome control was not approved, so it contains startup and zero replayed interactions. It cannot substantiate a React-component interaction profile. Playwright journey traces contain the automated filtering measurements.

Raw reports: [Redact budgets](artifacts/budget-dist.json), [React DOM budgets](artifacts/budget-dist-react.json), [renderer comparison and observed network assets](artifacts/renderer-comparison.json). Browser trace archives remain local and are ignored by Git.

## Reproduce and release

See [README](README.md) for the pinned runtime, validation commands, renderer switch, and field sampling configuration. All metric beacons are disabled unless a collection endpoint is configured; browser events remain available locally. Before a later release, run both builds and functional checks from the same commit, then run bun run measure on a quiet machine. Select React DOM if required flows fail or the measured cold-entry/interaction gate no longer passes.
