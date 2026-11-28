import { spawnSync } from 'node:child_process';

const platform = process.platform === 'win32' ? 'windows' : process.platform;
const arch = process.arch === 'arm64' ? 'aarch64' : 'x64';
// This dated npm artifact reports Bun 1.4.5-canary.1 (67d1f55fb).
const artifact = `@oven/bun-${platform}-${arch}@1.4.4-canary.20261117.1`;
const result = spawnSync('npm', ['install', '--prefix', '.tools', '--save-exact', artifact], {
  stdio: 'inherit',
});
process.exitCode = result.status ?? 1;
