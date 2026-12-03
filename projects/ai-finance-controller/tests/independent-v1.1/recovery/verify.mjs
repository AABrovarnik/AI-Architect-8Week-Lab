import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { forecastOracle, metrics } from '../runner/oracle.mjs';
import { validate } from '../runner/validator.mjs';

const recoveredCommit = 'a20b94f84c0c6a37129eea59d8cb5ba390050766';
const audit = fileURLToPath(new URL('../', import.meta.url));
const project = fileURLToPath(new URL('../../../', import.meta.url));
const bytes = path => readFileSync(join(audit, path));
const read = path => JSON.parse(bytes(path));
const sha = value => createHash('sha256').update(value).digest('hex');
const normalize = value => Buffer.from(value.toString('utf8').replace(/\r\n/g, '\n'));
const hashMatches = (data, hash, path) => sha(data) === hash ||
  (/\.(?:md|json|mjs|js)$/.test(path) && sha(normalize(data)) === hash);
const git = (...args) => execFileSync('git', args, { cwd: project, encoding: 'utf8' }).trimEnd();
const tree = (revision, ...paths) => git('ls-tree', '-r', revision, '--', ...paths).split(/\r?\n/).map(line => {
  const [object, path] = line.split('\t');
  return [path, object.split(' ').at(-1)];
});
const blob = value => createHash('sha1').update('blob ' + value.length + '\0').update(value).digest('hex');
const manifest = read('RUN_MANIFEST.json');
const base = new Map(tree(manifest.baseline, '.'));
const archived = tree(recoveredCommit, 'tests/independent-v1.1');
const fixtureSets = ['inputs', 'inputs-manual-uuid', 'inputs-baseline-sample'];
const cases = new Map(fixtureSets.flatMap(name => read('fixtures/' + name + '.json').cases).map(row => [row.id, row]));
const expected = Object.assign({}, ...['expectations', 'expectations-manual-uuid', 'expectations-baseline-sample']
  .map(name => read('fixtures/oracle/' + name + '.json').cases));
const idx = read('runs/index.json');
const assessment = read('results/llm-assertions.json');
const backtest = read('results/deterministic-backtest.json');
const runById = new Map();
const payloadHashes = new Set();

for (const [path, actualBlob] of archived) {
  const data = readFileSync(join(project, path));
  assert.ok(blob(data) === actualBlob || (/\.(?:md|json|mjs|js)$/.test(path) && blob(normalize(data)) === actualBlob), path);
  if (path.endsWith('.json')) JSON.parse(data);
  if (path.endsWith('.gz')) gunzipSync(data);
}
for (const source of manifest.source.sources) {
  assert.equal(base.get(source.path), source.blob_sha, source.path);
  assert.ok(hashMatches(readFileSync(join(project, source.path)), source.worktree_sha256, source.path), source.path);
}
for (const group of ['fixture', 'runner', 'result']) {
  const folder = group === 'result' ? 'results' : group === 'fixture' ? 'fixtures' : 'runner';
  for (const { path, sha256 } of manifest[group + '_hashes']) {
    assert.ok(hashMatches(bytes(folder + '/' + path), sha256, path), path);
  }
}
for (const test of manifest.source.tzBlobChecks) assert.equal(base.get(test.path), test.expected, test.path);

assert.equal(idx.length, manifest.invocation_count_including_probes);
assert.equal(new Set(idx.map(row => row.session_id)).size, idx.length);
const indexedLogs = idx.map(row => row.log).sort();
assert.deepEqual(readdirSync(join(audit, 'runs')).filter(path => path.endsWith('.json.gz'))
  .map(path => 'runs/' + path).sort(), indexedLogs);
for (const record of idx) {
  const data = bytes(record.log);
  assert.equal(sha(data), record.log_sha256, record.log);
  const run = JSON.parse(gunzipSync(data));
  for (const key of ['run_id', 'session_id', 'case_id', 'repeat', 'mode', 'payload_sha256', 'start_utc', 'end_utc']) {
    assert.equal(run[key], record[key], record.log + '/' + key);
  }
  assert.ok(!runById.has(run.run_id), run.run_id);
  assert.ok(Number.isFinite(Date.parse(run.start_utc)) && Date.parse(run.end_utc) >= Date.parse(run.start_utc), record.log);
  const events = run.stdout.trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  assert.equal(events.find(event => event.type === 'thread.started')?.thread_id, run.session_id, record.log);
  const response = events.filter(event => event.type === 'item.completed' && event.item?.type === 'agent_message').at(-1);
  assert.equal(response?.item.text ?? null, run.raw_response, record.log);
  assert.equal(sha(gunzipSync(bytes('runs/payloads/' + run.payload_sha256 + '.txt.gz'))), run.payload_sha256, record.log);
  payloadHashes.add(run.payload_sha256);
  runById.set(run.run_id, { run, index: record });
}
assert.deepEqual(readdirSync(join(audit, 'runs/payloads')).sort(),
  [...payloadHashes].map(sha256 => sha256 + '.txt.gz').sort());

const recovered = [];
const recordResult = (row, type, state, extra = {}) => {
  const saved = runById.get(row.run_id);
  if (row.run_id) {
    assert.ok(saved, row.run_id);
    for (const key of ['case_id', 'repeat']) assert.equal(row[key], saved.run[key], row.run_id);
    if (row.mode) assert.equal(row.mode, saved.run.mode, row.run_id);
  }
  recovered.push({
    type, case_id: row.case_id, mode: row.mode ?? saved?.run.mode ?? null, repeat: row.repeat ?? null,
    state, prior_outcome: row.status ?? null,
    ...(row.chain ? { chain: row.chain } : {}),
    ...(saved ? { run_id: saved.run.run_id, session_id: saved.run.session_id, evidence: saved.index.log } : {}),
    ...extra
  });
};

let rescored = 0;
for (const row of assessment.assertions) {
  if (row.status === 'NOT_RUN' && row.mode === 'cli-assisted-sqlite') continue;
  const saved = runById.get(row.run_id);
  assert.ok(saved, row.case_id);
  if (row.status === 'BLOCKED' && row.mode === 'cli-assisted-sqlite') {
    recordResult(row, 'fixture', 'BLOCKED', { reason: row.reason });
    continue;
  }
  assert.equal(saved.run.status, 'COMPLETED', row.case_id);
  assert.equal(saved.run.code, 0, row.case_id);
  assert.deepEqual(saved.run.unexpected_item_types, [], row.case_id);
  const verified = validate(cases.get(row.case_id), expected[row.case_id], saved.run).assertions;
  assert.deepEqual(verified, row.assertions, row.case_id + '/' + row.repeat);
  assert.equal(row.status, verified.some(check => check.status === 'FAIL') ? 'FAIL' : 'PASS');
  recordResult(row, 'fixture', 'COMPLETED');
  rescored++;
}
assert.equal(rescored, manifest.isolated_sessions_distinct_for_scored_fixture_runs);

// v1 was stopped before the outage. The recorded launch command used eight FIFO workers.
// A worker waits for its current run to save its record before taking another slot.
const legacy = assessment.assertions.filter(row => row.mode === 'cli-assisted-sqlite');
const legacySaved = legacy.filter(row => row.log).length;
assert.ok(legacy.every((row, index) => Boolean(row.log) === (index < legacySaved)));
const lastPossibleDispatch = legacySaved + 8;
for (const [index, row] of legacy.entries()) {
  assert.ok(assessment.assertions.some(other => other.case_id === row.case_id && other.repeat === row.repeat &&
    other.mode === 'cli-assisted-sqlite-v2' && ['PASS', 'FAIL'].includes(other.status)));
  if (row.log) continue;
  const potentiallyDispatched = index < lastPossibleDispatch;
  recordResult(row, 'fixture', potentiallyDispatched ? 'BLOCKED' : 'NOT_STARTED', {
    dispatch: potentiallyDispatched ? 'UNCONFIRMED' : 'BEYOND_FIFO_DISPATCH_BOUND',
    reason: 'SQLite v1 withdrawn; equivalent slot completed with SQLite v2'
  });
}
for (const row of assessment.e2e) {
  assert.equal(row.status, row.assertions.some(check => check.status === 'FAIL') ? 'FAIL' : 'PASS');
  recordResult(row, 'E2E-boundary', 'COMPLETED');
}
assert.equal(assessment.e2e.filter(row => row.case_id.startsWith('E2E-')).length,
  manifest.e2e_scheduled_downstream_invocations);
assert.deepEqual(assessment.e2e, read('runs/e2e-boundaries.json'));
for (const row of manifest.probes) recordResult({ ...row, status: row.probe_outcome },
  'isolation-probe', row.probe_outcome === 'PASS' ? 'COMPLETED' : 'BLOCKED');

const forecast = read('results/frozen-forecasts.json');
assert.equal(sha(JSON.stringify(forecast.predictions)), forecast.prediction_sha256);
assert.ok(hashMatches(bytes('results/frozen-forecasts.json'), backtest.frozen_forecast_file_sha256, 'frozen-forecasts.json'));
for (const row of forecast.predictions) {
  const path = 'fixtures/snapshots/' + row.basis + '/' + row.month + '.json';
  const snapshot = read(path);
  assert.ok(hashMatches(bytes(path), row.snapshot_file_sha256, path), path);
  assert.equal(sha(JSON.stringify(snapshot)), row.snapshot_sha256, path);
  assert.deepEqual(row.prediction, forecastOracle(snapshot.input), path);
}
const regenerated = gunzipSync(bytes('results/regenerated-dataset.json.gz'));
assert.equal(sha(regenerated), backtest.generated_dataset_sha256);
const dataset = JSON.parse(regenerated);
for (const [key, count] of Object.entries(backtest.baseline_counts)) assert.equal(dataset[key].length, count);
const savedReference = JSON.parse(readFileSync(join(project, 'tests/v1.1/backtest_results.json')));
assert.deepEqual(read('results/regenerated-reference-results.json'), savedReference);
assert.equal(read('results/reference-run.json').code, 0);
assert.equal(backtest.independent_comparison.exact_field_differences.length, 0);
assert.ok([...backtest.assertions, ...backtest.metric_assertions].every(check => check.status === 'PASS'));
for (const basis of ['baseline', 'fresh']) {
  for (const rows of [backtest.scored[basis], ...Object.values(assessment.llmMetrics).map(mode => mode[basis].scored)]) {
    for (const row of rows) {
      const holdout = read('fixtures/holdout/' + basis + '/' + row.month + '.json');
      assert.equal(row.actual, holdout.actual[row.category_id]);
    }
  }
  const planned = forecast.predictions.filter(row => row.basis === basis).flatMap(row =>
    row.prediction.rows.map(() => ({ stress: row.stress })));
  for (const [group, include] of [['all', () => true], ['standard', row => !row.stress], ['stress', row => row.stress]]) {
    assert.deepEqual(metrics(backtest.scored[basis].filter(include), planned.filter(include).length), backtest.summarized[basis][group]);
    for (const mode of Object.values(assessment.llmMetrics)) {
      assert.deepEqual(metrics(mode[basis].scored.filter(include), planned.filter(include).length), mode[basis].summary[group]);
    }
  }
}
for (const row of backtest.scenarios) recordResult({ case_id: row.test_id, status: row.status },
  'backtest', 'COMPLETED', { evidence: 'results/deterministic-backtest.json' });

const family = read('results/family-model.json');
for (const row of family.assertions) {
  assert.equal(row.status, JSON.stringify(row.actual) === JSON.stringify(row.expected) ? 'PASS' : 'FAIL', row.id);
  recordResult({ case_id: row.id, status: row.status }, 'family-mock', 'COMPLETED', { evidence: 'results/family-model.json' });
}
for (const row of family.backend) recordResult({ case_id: row.id, status: row.status }, 'backend', 'BLOCKED',
  { evidence: 'results/family-model.json', reason: row.reason });
const series = [
  { id: 'PS01-PS03-no-calculator', state: 'COMPLETED', ...manifest.mode['cli-no-calculator'].all.counts },
  { id: 'PS02-PS03-sqlite-v2', state: 'COMPLETED', ...manifest.mode['cli-assisted-sqlite-v2'].all.counts },
  { id: 'PS02-PS03-sqlite-v1', state: 'INTERRUPTED', ...manifest.mode['cli-assisted-sqlite'].all.counts,
    unconfirmed_dispatch_slots: lastPossibleDispatch - legacySaved, reason: 'Stopped before outage because the test calculator was defective' },
  { id: 'ps01-uuid', state: 'COMPLETED', ...manifest.manualUuidRechecks.counts },
  { id: 'ps01-baseline-sample', state: 'COMPLETED', ...manifest.baselineSample.counts },
  { id: 'family-e2e', state: 'COMPLETED', downstream_calls: manifest.e2e_attempted_downstream_invocations },
  { id: 'reference-and-fresh-backtest', state: 'COMPLETED', reference_rows: backtest.scored.baseline.length, fresh_rows: backtest.scored.fresh.length },
  { id: 'application-backend', state: 'BLOCKED', checks: family.backend.length, reason: 'No application backend in pinned baseline' },
  { id: 'remote-sha-check-original-turn', state: 'INTERRUPTED', reason: 'Push succeeded, final ls-remote output was lost when the turn stopped' }
];
const registry = {
  recovered_commit: recoveredCommit, verified_utc: new Date().toISOString(), baseline: manifest.baseline,
  state_definitions: {
    COMPLETED: 'Execution and evaluation are recoverable; prior FAIL remains a completed test.',
    INTERRUPTED: 'The series or operation was stopped before it concluded.',
    NOT_STARTED: 'Slot outside the observed FIFO dispatch bound.',
    BLOCKED: 'Missing prerequisite or invalid test harness, including unconfirmed slots after the SQLite v1 stop.'
  },
  integrity: { archived_files: archived.length, source_files: base.size, tz_blob_checks: manifest.source.tzBlobChecks.length,
    indexed_invocations: idx.length, distinct_payloads: payloadHashes.size, rescored_fixture_runs: rescored,
    frozen_months: forecast.predictions.length, e2e_boundaries: assessment.e2e.length },
  rerun_required: [],
  series, entries: recovered
};
if (process.argv.includes('--write-registry')) {
  writeFileSync(join(audit, 'recovery/TEST_REGISTRY.json'), JSON.stringify(registry, null, 2) + '\n', { flag: 'wx' });
}
console.log(JSON.stringify(registry.integrity, null, 2));
