import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { halfUp } from './oracle.mjs';

const program = fileURLToPath(new URL('./sql-calculator.mjs', import.meta.url));
const points = [[-5, 2], [5, 2], [0, 11], [25000000000, 3000000], [15000000000, 2000000],
  [750000000, 1000], [1500001, 2], [90000000000000, 700001], [1, 7], [-7, 8]];
const jobs = points.map(([numerator, denominator]) => ({ op: 'half_up', numerator, denominator }));
const request = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'calculate', arguments: { jobs } } };
const outputs = ['v1', 'v2'].map(version => {
  const args = [program, ...(version === 'v2' ? ['--v2'] : [])];
  const result = spawnSync(process.execPath, args, { input: JSON.stringify(request) + '\n', encoding: 'utf8' });
  const response = JSON.parse(result.stdout);
  const actual = JSON.parse(response.result.content[0].text).values;
  const assertions = jobs.map(({ numerator, denominator }, index) => {
    const expected = halfUp(BigInt(numerator), BigInt(denominator));
    return { numerator, denominator, expected, actual: actual[index], status: actual[index] === expected ? 'PASS' : 'FAIL' };
  });
  return { version, code: result.status, stdout: result.stdout, stderr: result.stderr, assertions };
});
writeFileSync(fileURLToPath(new URL('../results/calculator-selfcheck.json', import.meta.url)), JSON.stringify({ request, outputs }, null, 2) + '\n');
const failed = outputs.map(row => row.assertions.filter(assertion => assertion.status === 'FAIL').length);
console.log(JSON.stringify({ tested_per_version: jobs.length, failed_v1: failed[0], failed_v2: failed[1] }));
if (failed[1]) process.exitCode = 1;
