import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const mode = process.argv[2] || 'quick';
const findings = [];
const add = (level, file, message) => findings.push({ level, file, message });
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const changed = new Set(execFileSync('git', ['diff', '--name-only', '-z', 'HEAD'], { encoding: 'utf8' }).split('\0').filter(Boolean));
const untracked = new Set(execFileSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean));
const files = mode === 'quick' ? tracked.filter(f => changed.has(f) || untracked.has(f)) : tracked;
for (const file of files) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) continue;
  if (!/\.(?:[cm]?js|mts|ts|cs|json|ya?ml|md|env)$/i.test(file)) continue;
  if (fs.statSync(file).size > 4 * 1024 * 1024) continue;
  const content = fs.readFileSync(file, 'utf8');
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(content) && !file.startsWith('scripts/security/'))
    add('error', file, 'Private key material');
  if (/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/.test(content) && !file.startsWith('scripts/security/'))
    add('warning', file, 'Possible cloud access key; review');
  if (file.startsWith('src/') && /nodeIntegration\s*:\s*true/.test(content))
    add('warning', file, 'Review renderer Node integration');
  if (file.startsWith('src/') && /\b(?:execSync|execFileSync|execFile)\s*\(/.test(content))
    add('info', file, 'Review shell execution where applicable');
  if (file === 'src/electron/main.js' && /-EncodedCommand/i.test(content))
    add('warning', file, 'Encoded command reference; review startup behavior');
  if (file.startsWith('src/windows-startup/') && /(?:powershell|cmd\.exe|WebClient|HttpClient|DllImport|ProcessStartInfo\s*\()/i.test(content))
    add('warning', file, 'Review startup agent capabilities');
}
if (mode === 'build') {
  const root = process.argv[3];
  if (!root) throw new Error('Provide a packaged directory');
  const agent = path.join(root, 'resources', 'windows-startup', 'TokenMonitor.StartupAgent.exe');
  if (!fs.existsSync(agent)) add('error', agent, 'Missing startup agent');
  else console.log('Startup agent SHA-256:', crypto.createHash('sha256').update(fs.readFileSync(agent)).digest('hex'));
  const manifest = JSON.parse(fs.readFileSync('scripts/vendor/tokscale.json', 'utf8'));
  const binary = path.join(root, 'resources', 'app.asar.unpacked', 'node_modules', '@tokscale', 'cli-win32-x64-msvc', 'bin', 'tokscale.exe');
  if (!fs.existsSync(binary)) add('error', binary, 'Missing pinned binary');
  else if (crypto.createHash('sha256').update(fs.readFileSync(binary)).digest('hex') !== manifest.platforms['win32-x64'].sha256)
    add('error', binary, 'Pinned binary hash mismatch');

}
for (const f of findings) console.log(JSON.stringify(f));
console.log('Security findings:', findings.length);
if (mode === 'build' && findings.some(f => f.level === 'error')) process.exitCode = 1;
