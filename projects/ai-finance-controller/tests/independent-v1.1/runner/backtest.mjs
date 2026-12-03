import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, copyFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { isDeepStrictEqual as equal } from 'node:util';
import { gzipSync } from 'node:zlib';
import { metrics, forecastOracle, net, sum, categories } from './oracle.mjs';

const audit = fileURLToPath(new URL('../', import.meta.url));
const project = fileURLToPath(new URL('../../../', import.meta.url));
const out = join(audit, 'results');
mkdirSync(out, { recursive: true });
const input = (...names) => join(audit, 'fixtures', ...names);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (name, value) => writeFileSync(join(out, name), JSON.stringify(value, null, 2) + '\n');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const check = (id, expected, actual) => ({ id, status: equal(expected, actual) ? 'PASS' : 'FAIL', expected, actual });
const basisNames = ['baseline', 'fresh'];
const monthFiles = Object.fromEntries(basisNames.map(basis => [basis, readdirSync(input('snapshots', basis)).sort()]));

// Read snapshot files only during prediction and freeze the exact output bytes.
const predictions = [];
for (const basis of basisNames) for (const file of monthFiles[basis]) {
  const bytes = readFileSync(input('snapshots', basis, file));
  const { input: modelInput, stress } = JSON.parse(bytes);
  predictions.push({ basis, month: file.slice(0, -5), stress, snapshot_sha256: digest(JSON.stringify(JSON.parse(bytes))),
    snapshot_file_sha256: digest(bytes), prediction: forecastOracle(modelInput) });
}
save('frozen-forecasts.json', { frozen_utc: new Date().toISOString(), prediction_sha256: digest(JSON.stringify(predictions)), predictions });
const freezeHash = digest(readFileSync(join(out, 'frozen-forecasts.json')));

const frozenReference = join(project, 'tests/v1.1');
const temp = mkdtempSync(join(tmpdir(), 'afc-reference-'));
copyFileSync(join(frozenReference, 'reference_backtest.js'), join(temp, 'reference_backtest.js'));
const started = new Date().toISOString();
const referenceRun = spawnSync(process.execPath, ['reference_backtest.js'], { cwd: temp, encoding: 'utf8', windowsHide: true });
const ended = new Date().toISOString();
save('reference-run.json', { command: ['node', 'reference_backtest.js'], cwd: temp, node: process.version,
  start_utc: started, end_utc: ended, code: referenceRun.status, stdout: referenceRun.stdout, stderr: referenceRun.stderr });
if (referenceRun.status !== 0) throw Error('Historic reference execution failed');
const generatedBytes = readFileSync(join(temp, 'synthetic_dataset.json'));
const generated = JSON.parse(generatedBytes);
const generatedResults = read(join(temp, 'backtest_results.json'));
const reference = read(join(frozenReference, 'backtest_results.json'));
writeFileSync(join(out, 'regenerated-dataset.json.gz'), gzipSync(generatedBytes));
writeFileSync(join(out, 'regenerated-reference-results.json'), readFileSync(join(temp, 'backtest_results.json')));
const checks = [check('reference-results', reference, generatedResults)];
if (checks[0].status === 'PASS') checks[0] = check('reference-results', 'JSON equal', 'JSON equal');

const recurrence = [];
const scored = Object.fromEntries(basisNames.map(basis => [basis, []]));
const totals = { transactions: 0, plans: 0, commitments: 0 };
const inspectDataset = (data, snapshot, end) => {
  const problems = [];
  const keys = new Set();
  const dateValid = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
  for (const row of data.transactions) {
    const key = JSON.stringify([row.family_id, row.member_id, row.account_id, row.source_system, row.external_id]);
    if (keys.has(key)) problems.push(['duplicate', row.id]);
    keys.add(key);
    if (!dateValid(row.date) || !dateValid(row.known_at) || row.date > row.known_at || !row.date.startsWith(data.month)) problems.push(['date', row.id]);
    if (!(Number.isSafeInteger(row.amount_minor) && row.amount_minor > 0) || !data.members.includes(row.member_id)
      || !row.account_id.startsWith(row.member_id + '-')) problems.push(['amount-or-owner', row.id]);
  }
  for (const row of data.commitments) {
    const links = data.transactions.filter(tx => tx.commitment_id === row.id);
    if (!dateValid(row.known_at) || !dateValid(row.due_date) || row.known_at > row.due_date || !row.due_date.startsWith(data.month) ||
      links.length !== 1 || links[0].amount_minor !== row.amount_minor || links[0].member_id !== row.member_id ||
      links[0].category_id !== row.category_id || links[0].date !== row.due_date) problems.push(['commitment', row.id]);
  }
  for (const pair of new Set(data.transactions.map(row => row.transfer_pair_id).filter(Boolean))) {
    const rows = data.transactions.filter(row => row.transfer_pair_id === pair);
    if (rows.length !== 2 || rows[0].amount_minor !== rows[1].amount_minor || rows[0].date !== rows[1].date ||
      rows[0].type === rows[1].type || rows[0].account_id === rows[1].account_id) problems.push(['transfer', pair]);
  }
  const asOf = snapshot.input.budget_report.period.as_of;
  const visible = data.transactions.filter(row => row.date <= asOf && row.known_at <= asOf);
  const final = data.transactions.filter(row => row.date <= end && row.known_at <= end);
  const admittedCommitments = data.commitments.filter(row => row.known_at <= asOf && row.due_date <= end &&
    !visible.some(tx => tx.commitment_id === row.id));
  return { problems, visible, final, admittedCommitments };
};

for (const { basis, month, stress, prediction, snapshot_sha256 } of predictions) {
  const file = month + '.json';
  const data = read(basis === 'baseline' ? join(frozenReference, 'data', file) : input('fresh', file));
  const snapshot = read(input('snapshots', basis, file));
  const holdout = read(input('holdout', basis, file));
  const { problems, visible, final, admittedCommitments } = inspectDataset(data, snapshot, holdout.period_end);
  checks.push(check(month + '/raw-data', [], problems));
  checks.push(check(month + '/five-members', 5, new Set(data.members).size));
  checks.push(check(month + '/admitted-ids', snapshot.admitted_refs, visible.map(row => row.id)));
  checks.push(check(month + '/commitments-admitted', snapshot.input.future_commitments.items.map(row => row.id),
    admittedCommitments.map(row => row.id)));
  if (basis === 'baseline') {
    for (const field of Object.keys(totals)) {
      const recomputed = generated[field].filter(row => (row.month ?? row.date.slice(0, 7)) === month);
      totals[field] += data[field].length;
      const same = equal(data[field], recomputed);
      checks.push(check(month + '/ordered-' + field, { count: data[field].length, equal: true },
        { count: recomputed.length, equal: same }));
    }
    checks.push(check(month + '/metadata', { synthetic: generated.synthetic, seed: generated.seed, members: generated.members },
      { synthetic: data.synthetic, seed: data.seed, members: data.members }));
  }
  // Perturb only rows invisible on the cutoff date. Rebuild the snapshot monetary fields.
  const asOf = snapshot.input.budget_report.period.as_of;
  const changed = data.transactions.map(row => row.date > asOf || row.known_at > asOf ? { ...row, amount_minor: row.amount_minor + 901001 } : row);
  const changedSnapshot = structuredClone(snapshot);
  const stillVisible = changed.filter(row => row.date <= asOf && row.known_at <= asOf);
  for (const row of changedSnapshot.input.budget_report.rows) row.actual_minor = net(stillVisible, row.category_id);
  const mixed = changedSnapshot.input.category_profiles.find(row => row.method === 'mixed');
  if (mixed) mixed.variable_actual_minor = net(stillVisible.filter(row => !row.commitment_id), mixed.category_id);
  checks.push(check(month + '/holdout-change-payload-hash', snapshot_sha256, digest(JSON.stringify(changedSnapshot))));
  checks.push(check(month + '/holdout-change-prediction-hash', digest(JSON.stringify(prediction)), digest(JSON.stringify(forecastOracle(changedSnapshot.input)))));
  const originalWithoutForecast = structuredClone(snapshot.input.budget_report);
  for (const row of originalWithoutForecast.rows) {
    const category = row.category_id;
    checks.push(check(month + '/' + category + '/snapshot-actual', net(visible, category), row.actual_minor));
    checks.push(check(month + '/' + category + '/snapshot-plan',
      sum(data.plans.filter(row => row.category_id === category).map(row => row.amount_minor)), row.plan_minor));
    checks.push(check(month + '/' + category + '/holdout-actual', net(final, category), holdout.actual[category]));
    const ownerTotal = sum(data.members.map(member => net(visible.filter(row => row.member_id === member), category)));
    checks.push(check(month + '/' + category + '/family-sum', row.actual_minor, ownerTotal));
  }
  for (const row of prediction.rows) {
    const actual = holdout.actual[row.category_id];
    const record = { month, as_of: asOf, category_id: row.category_id, plan: row.plan_minor, observed: row.actual_minor,
      low: row.forecast_low_minor, base: row.forecast_base_minor, high: row.forecast_high_minor, actual,
      error: row.forecast_base_minor - actual };
    scored[basis].push({ ...record, stress });
    if (basis === 'baseline') {
      const expected = reference.backtest.find(row => row.month === month && row.category_id === record.category_id);
      for (const key of Object.keys(record)) {
        const assertion = check(month + '/' + row.category_id + '/' + key, expected?.[key], record[key]);
        if (assertion.status === 'FAIL') recurrence.push(assertion);
      }
    }
  }
}
checks.push(check('baseline/counts', { transactions: 7445, plans: 300, commitments: 60 }, totals));
const summarized = Object.fromEntries(basisNames.map(basis => [basis, { all: metrics(scored[basis]),
  standard: metrics(scored[basis].filter(row => !row.stress)), stress: metrics(scored[basis].filter(row => row.stress)) }]));
const metricChecks = [];
for (const [name, earlier, computed] of [['all', reference.metrics, summarized.baseline.all],
  ['standard', reference.standard_metrics, summarized.baseline.standard]]) {
  for (const [field, expected] of Object.entries(earlier)) {
    const actual = field === 'overrun_actual' ? computed.tp + computed.fn : field === 'overrun_detected' ? computed.tp : computed[field];
    const tolerance = field.endsWith('_pct') || field === 'mae_minor' ? 1e-8 : 0;
    metricChecks.push({ id: name + '/metric/' + field, expected, actual, tolerance,
      status: Math.abs(actual - expected) <= tolerance ? 'PASS' : 'FAIL' });
  }
}
const stressMonths = Object.fromEntries(scored.baseline.filter(row => row.stress).map(row => [row.month,
  { ...metrics(scored.baseline.filter(item => item.month === row.month)), total_error_minor: sum(scored.baseline.filter(item => item.month === row.month).map(item => item.error)) }]));
save('deterministic-backtest.json', { baseline_counts: totals, generated_dataset_sha256: digest(generatedBytes), frozen_forecast_file_sha256: freezeHash,
  reference_assertions: { passed: generatedResults.passed, total: generatedResults.total }, categories,
  independent_comparison: { compared_rows: scored.baseline.length, exact_field_differences: recurrence },
  scenarios: [
    { test_id: 'T10', ...check('standard-wape', true, summarized.baseline.standard.wape_pct <= 15) },
    { test_id: 'T11', ...check('late-growth', true, stressMonths['2026-04'].total_error_minor < 0) },
    { test_id: 'T12', ...check('fixed-already-paid-or-committed', 12, scored.baseline.filter(row => row.category_id === 'utilities' && row.base === row.actual).length) },
    { test_id: 'T13', ...check('unexpected-repair-outside-range', true, scored.baseline.some(row => row.month === '2026-08' && row.category_id === 'other' && row.actual > row.high)) },
    { test_id: 'T16', ...check('overrun-recall-education-target', 100, summarized.baseline.all.recall_pct) }
  ], summarized, stress_months: stressMonths, metric_assertions: metricChecks, assertions: checks, scored });
console.log(JSON.stringify({ summarized, exact_differences: recurrence,
  failed_assertions: [...checks, ...metricChecks].filter(row => row.status === 'FAIL').map(row => row.id) }, null, 2));
