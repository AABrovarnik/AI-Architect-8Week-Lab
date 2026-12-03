import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../', import.meta.url));
const runs = join(root, 'runs');
const payloads = join(runs, 'payloads');
const digest = value => createHash('sha256').update(value).digest('hex');
const windowsHome = process.env.USERPROFILE;
const fragments = [...new Set([windowsHome, windowsHome?.replaceAll('\\', '/'), windowsHome?.replaceAll('\\', '\\\\')]
  .filter(Boolean))].sort((a, b) => b.length - a.length);
const stripPath = value => fragments.reduce((text, fragment) => text.replaceAll(fragment, '<USERPROFILE>'), value);
const scrub = value => typeof value === 'string' ? stripPath(value) : Array.isArray(value) ? value.map(scrub) :
  value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, field]) => [key, scrub(field)])) : value;
const changed = [];
const decode = path => gunzipSync(readFileSync(path)).toString('utf8');
for (const name of readdirSync(runs).filter(file => file.endsWith('.json.gz'))) {
  const file = join(runs, name);
  const input = decode(file);
  const run = JSON.parse(input);
  const clean = scrub(run);
  const originalPayload = join(payloads, run.payload_sha256 + '.txt.gz');
  const payload = decode(originalPayload);
  const publicPayload = stripPath(payload);
  if (publicPayload !== payload) {
    if (!name.startsWith('ISOLATION-PROBE')) throw Error('Unexpected local path in a financial payload');
    clean.original_payload_sha256 = run.payload_sha256;
    clean.payload_sha256 = digest(publicPayload);
    const publicFile = join(payloads, clean.payload_sha256 + '.txt.gz');
    if (!existsSync(publicFile)) writeFileSync(publicFile, gzipSync(publicPayload));
    writeFileSync(file, gzipSync(JSON.stringify(clean)));
    unlinkSync(originalPayload);
  }
  if (JSON.stringify(clean) !== JSON.stringify(run)) {
    clean.publication_redaction = 'Local home directory prefix only; response, stdout, stderr or argv may contain <USERPROFILE>';
    clean.pre_redaction_record_sha256 = digest(input);
    writeFileSync(file, gzipSync(JSON.stringify(clean)));
    changed.push(name);
  }
}
for (const file of [join(root, 'results', 'reference-run.json'),
  ...readdirSync(runs).filter(file => file.startsWith('isolation') && file.endsWith('.json')).map(name => join(runs, name))]) {
  const source = readFileSync(file, 'utf8');
  const before = JSON.parse(source);
  const after = scrub(before);
  if (JSON.stringify(after) !== JSON.stringify(before)) {
    const tmp = file + '.tmp';
    writeFileSync(tmp, JSON.stringify(after, null, 2) + '\n');
    renameSync(tmp, file);
    changed.push(file.slice(root.length));
  }
}
const patterns = [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{20,}\b/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b/, /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/];
function verify(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) verify(path);
    else if (/\.(?:json|md|gz)$/i.test(path)) {
      const data = path.endsWith('.gz') ? decode(path) : readFileSync(path, 'utf8');
      if (stripPath(data) !== data || patterns.some(pattern => pattern.test(data))) {
        throw Error('Potential private content in ' + path.slice(root.length));
      }
    }
  }
}
verify(root);
console.log(JSON.stringify({ redacted_artifacts: changed.length, detected_publication_problems: 0, policy: 'Local home path prefix and credential-pattern audit' }));
