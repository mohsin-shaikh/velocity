const check = process.argv.includes('--check');
const result = Bun.spawnSync(
  ['bun', 'run', 'biome', 'format', '.', ...(check ? [] : ['--write'])],
  {
    stdout: 'inherit',
    stderr: 'inherit',
  },
);
process.exitCode = result.exitCode;
