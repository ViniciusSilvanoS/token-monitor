import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
if (process.platform !== 'win32') throw new Error('Windows build required.');
const builder = require.resolve('electron-builder/out/cli/cli');
const result = spawnSync(process.execPath, [builder, '--config', 'scripts/electron-builder.windows.config.js',
  '--win', 'nsis', '--x64', '--publish', 'never'], {
  stdio: 'inherit', env: { ...process.env, TOKEN_MONITOR_PERSONAL_BUILD: '1' }
});
if (result.status !== 0) process.exit(result.status ?? 1);
const check = spawnSync(process.execPath, ['scripts/security/check.mjs', 'build', 'dist/personal/win-unpacked'], { stdio: 'inherit' });
process.exit(check.status ?? 1);
