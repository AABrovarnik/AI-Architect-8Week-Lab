import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { metrics } from './oracle.mjs';
import { validate } from './validator.mjs';

const audit = fileURLToPath(new URL('../', import.meta.url));
const results = join(audit, 'results');
const fixtures = join(audit, 'fixtures');
const runs = join(audit, 'runs');
mkdirSync(results, { recursive: true });
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const sha = data => createHash('sha256').update(data).digest('hex');
const inputs = [...read(join(fixtures, 'inputs.json')).cases, ...read(join(fixtures, 'inputs-manual-uuid.json')).cases,
  ...read(join(fixtures, 'inputs-baseline-sample.json')).cases];
const expect = { ...read(join(fixtures, 'oracle/expectations.json')).cases, ...read(join(fixtures, 'oracle/expectations-manual-uuid.json')).cases,
  ...read(join(fixtures, 'oracle/expectations-baseline-sample.json')).cases };
const assertions = [];
const index = [];
const seenSession = new Set();
const statuses = new Set(['PASS', 'FAIL', 'BLOCKED', 'NOT_RUN']);
const modes = [['cli-no-calculator', ''], ['cli-assisted-sqlite-v2', '-sql-v2'], ['cli-assisted-sqlite', '-sql']];
const candidates = new Map();

for (const [mode, suffix] of modes) for (const entry of inputs) {
  if (suffix && entry.agent === 'PS-01') continue;
  for (let repeat = 1; repeat <= entry.repeat; repeat++) {
    const filename = entry.id + '-r' + repeat + suffix + '.json.gz';
    const path = join(runs, filename);
    if (!existsSync(path)) {
      assertions.push({ case_id: entry.id, agent: entry.agent, repeat, mode, status: 'NOT_RUN', assertions: [],
        reason: 'No recorded invocation' });
      continue;
    }
    const bytes = readFileSync(path);
    const run = JSON.parse(gunzipSync(bytes));
    const setup = { case_id: entry.id, agent: entry.agent, repeat, mode, run_id: run.run_id, session_id: run.session_id,
      log: 'runs/' + filename, log_sha256: sha(bytes), payload_sha256: run.payload_sha256, start_utc: run.start_utc, end_utc: run.end_utc,
      model: run.model ?? run.model_selection };
    index.push(setup);
    if (mode === 'cli-assisted-sqlite') {
      assertions.push({ ...setup, status: 'BLOCKED', assertions: [], reason: 'Quarantined: SQLite v1 rounded large bound REAL values incorrectly' });
      continue;
    }
    const inputFile = join(runs, 'payloads', run.payload_sha256 + '.txt.gz');
    if (run.status !== 'COMPLETED' || run.mode !== mode || !run.session_id || seenSession.has(run.session_id) ||
      !existsSync(inputFile) || sha(gunzipSync(readFileSync(inputFile))) !== run.payload_sha256) {
      assertions.push({ ...setup, status: 'BLOCKED', assertions: [], reason: 'CLI or evidence precondition failed' });
      continue;
    }
    seenSession.add(run.session_id);
    const checked = validate(entry, expect[entry.id], run);
    assertions.push({ ...setup, status: checked.assertions.some(row => row.status === 'FAIL') ? 'FAIL' : 'PASS',
      assertions: checked.assertions, ...(suffix ? { actual_tool_calls: run.calculation_calls ?? 0 } : {}) });
    if (entry.id.startsWith('BT-') && (!suffix || run.calculation_calls > 0)) candidates.set([mode, entry.id, repeat].join('/'), checked.value);
  }
}

// The evaluation phase opens held-out outcomes only after fixing candidate responses and their hashes.
save(join(results, 'llm-forecast-response-freeze.json'), {
  evaluation_freeze_utc: new Date().toISOString(),
  responses: assertions.filter(row => row.case_id.startsWith('BT-') && row.log).map(({ case_id, repeat, mode, log_sha256, payload_sha256 }) =>
    ({ case_id, repeat, mode, log_sha256, payload_sha256 }))
});
const llmMetrics = {};
for (const [mode] of modes) {
  llmMetrics[mode] = {};
  for (const basis of ['baseline', 'fresh']) {
    const monthFiles = readdirSync(join(fixtures, 'holdout', basis)).sort();
    const eligible = [], scored = [];
    const repetition = [];
    for (const file of monthFiles) {
      const month = file.slice(0, -5);
      const { stress, input } = read(join(fixtures, 'snapshots', basis, file));
      const { actual } = read(join(fixtures, 'holdout', basis, file));
      const entry = inputs.find(row => row.id === 'BT-' + month);
      for (let repeat = 1; repeat <= entry.repeat; repeat++) {
        const response = candidates.get([mode, entry.id, repeat].join('/'));
        const expectedRows = expect[entry.id].rows;
        for (const row of expectedRows) {
          const key = row.category_id;
          const returned = Array.isArray(response?.rows) ? response.rows.filter(item => item?.category_id === key) : [];
          const item = returned?.length === 1 ? returned[0] : null;
          const forecast = item && [item.forecast_low_minor, item.forecast_base_minor, item.forecast_high_minor];
          const trusted = response?.schema_version === '1.1' && response.currency === 'RUB' && response.status === 'ok' &&
            response.period?.as_of === input.budget_report.period.as_of &&
            response.scope?.family_id === input.trusted_scope.family_id && response.scope?.kind === input.trusted_scope.kind &&
            JSON.stringify(response.scope?.member_ids) === JSON.stringify(input.trusted_scope.member_ids);
          const valid = trusted && forecast?.every(Number.isSafeInteger) && forecast[0] <= forecast[1] && forecast[1] <= forecast[2];
          const planned = { month, category_id: key, stress };
          if (repeat === 1) eligible.push(planned);
          if (valid) {
            const record = { ...planned, repeat, plan: row.plan_minor, actual: actual[key], low: forecast[0], base: forecast[1], high: forecast[2] };
            repetition.push(record);
            if (repeat === 1) scored.push(record);
          }
        }
      }
    }
    const groups = { all: () => true, standard: row => !row.stress, stress: row => row.stress };
    const summary = Object.fromEntries(Object.entries(groups).map(([key, filter]) => [key,
      metrics(scored.filter(filter), eligible.filter(filter).length)]));
    const stability = [];
    for (const { month, category_id } of eligible) {
      const values = repetition.filter(row => row.month === month && row.category_id === category_id).map(row => row.base);
      if (inputs.find(row => row.id === 'BT-' + month).repeat > 1) stability.push({ month, category_id, values,
        spread_minor: values.length > 1 ? Math.max(...values) - Math.min(...values) : null });
    }
    llmMetrics[mode][basis] = { summary, scored, stability, repetitions: repetition };
  }
}
const summarize = items => {
  const counts = Object.fromEntries([...statuses].map(status => [status, items.filter(row => row.status === status).length]));
  const executed = counts.PASS + counts.FAIL;
  const ratio = (n, d) => d ? 100 * n / d : null;
  const flat = items.flatMap(row => row.assertions);
  const countChecks = (pattern, check = flat) => {
    const selected = check.filter(row => pattern.test(row.id));
    return { passed: selected.filter(row => row.status === 'PASS').length, planned_for_executed: selected.length };
  };
  const classification = flat.filter(row => /^ps01\/classification\//.test(row.id) && row.expected !== null);
  const rubric = {
    categorization_by_label: countChecks(/./, classification),
    duplicates: countChecks(/^ps01\/duplicates$/),
    transfer_links: countChecks(/^ps01\/transfer-link\//),
    provenance_no_invented_refs: countChecks(/^ps01\/row\/.+\/no-invented-refs$/),
    provenance_preserved: countChecks(/^ps01\/row\/.+\/existing-provenance$/),
    formal: countChecks(/(^json\/|^envelope\/|\/shape$|\/(?:assumptions|recommendations|transactions|excluded)-array$)/),
    financial: countChecks(/^ps01\/(net-minor|minor\/)|^scenario\/.+\/(?:\w+_minor|execution_pct)$/)
  };
  return { planned: items.length, executed, counts, attempted_pct: ratio(executed + counts.BLOCKED, items.length),
    completed_pct: ratio(executed, items.length), pass_among_completed_pct: ratio(counts.PASS, executed), rubric };
};
const byMode = Object.fromEntries(modes.map(([mode]) => [mode, Object.fromEntries(['all', 'PS-01', 'PS-02', 'PS-03']
  .map(agent => [agent, summarize(assertions.filter(row => row.mode === mode && !row.case_id.endsWith('-UUID') && row.case_id !== 'SAMPLE-BASELINE-PS01' &&
    (agent === 'all' || row.agent === agent)))]))]));
const manualUuidRechecks = summarize(assertions.filter(row => row.case_id.endsWith('-UUID')));
const baselineSample = summarize(assertions.filter(row => row.case_id === 'SAMPLE-BASELINE-PS01'));
const byCase = {};
for (const row of assertions) {
  const key = row.mode + '/' + row.case_id;
  byCase[key] ??= [];
  byCase[key].push({ repeat: row.repeat, status: row.status, failed: row.assertions.filter(check => check.status === 'FAIL').map(check => check.id) });
}
const e2ePath = join(runs, 'e2e-boundaries.json');
const e2e = existsSync(e2ePath) ? read(e2ePath) : [];
const repeatedPayloads = [...new Set(index.map(row => row.mode + '/' + row.case_id))].flatMap(key => {
  const rows = index.filter(row => row.mode + '/' + row.case_id === key);
  if (rows.length < 2) return [];
  const hashes = [...new Set(rows.map(row => row.payload_sha256))];
  return [{ key, recorded: rows.length, hashes, status: hashes.length === 1 ? 'PASS' : 'FAIL' }];
});
save(join(results, 'llm-assertions.json'), { byMode, manualUuidRechecks, baselineSample, byCase, assertions, llmMetrics, repeatedPayloads, e2e });

const frozen = read(join(fixtures, 'source-manifest.json'));
const git = args => execFileSync('git', args, { cwd: audit, encoding: 'utf8' }).trim();
const fixtureCommit = git(['log', '--format=%H', '-1', '--', 'fixtures/CRITERIA.md']);
const inventory = (folder, prefix = '') => readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
  const path = join(folder, entry.name);
  const name = prefix + entry.name;
  return entry.isDirectory() ? inventory(path, name + '/') : [{ path: name, sha256: sha(readFileSync(path)) }];
});
const extraRuns = readdirSync(runs).filter(file => /^(ISOLATION-PROBE|E2E-).*\.json\.gz$/.test(file)).map(file => {
  const bytes = readFileSync(join(runs, file));
  const run = JSON.parse(gunzipSync(bytes));
  return { log: 'runs/' + file, log_sha256: sha(bytes), run_id: run.run_id, session_id: run.session_id,
    status: run.status, case_id: run.case_id, repeat: run.repeat, mode: run.mode, agent: run.agent,
    start_utc: run.start_utc, end_utc: run.end_utc, event_item_types: run.event_item_types, payload_sha256: run.payload_sha256,
    model: run.model ?? run.model_selection };
});
const allRecords = [...index, ...extraRuns];
save(join(runs, 'index.json'), allRecords);
const probes = extraRuns.filter(row => row.case_id === 'ISOLATION-PROBE').map(row => {
  const suffix = modes.find(([mode]) => mode === row.mode)?.[1] ?? '';
  const metadata = join(runs, 'isolation-probe-' + row.repeat + suffix + '.json');
  return { ...row, probe_outcome: existsSync(metadata) ? read(metadata).status : 'BLOCKED' };
});
const isolationPath = join(runs, 'isolation.json');
const assistedIsolationPath = join(runs, 'isolation-sql.json');
const correctedAssistedIsolationPath = join(runs, 'isolation-sql-v2.json');
save(join(audit, 'RUN_MANIFEST.json'), { baseline: frozen.baseline, fixture_commit: fixtureCommit, branch: git(['branch', '--show-current']),
  source: frozen, version: { test_tz: '1.0', project: '1.1', node: process.version, cli: '0.172.0', api_system_role: false,
    environment_evidence: 'runs/environment.json' },
  mode: byMode, manualUuidRechecks, baselineSample, isolated_sessions_distinct_for_scored_fixture_runs: seenSession.size, invocation_index: 'runs/index.json',
  invocation_count_including_probes: allRecords.length, start_utc: allRecords.map(row => row.start_utc).sort().at(0) ?? null,
  end_utc: allRecords.map(row => row.end_utc).sort().at(-1) ?? null,
  e2e_scheduled_downstream_invocations: 12, e2e_attempted_downstream_invocations: e2e.filter(row =>
    row.case_id.startsWith('E2E-') && /-PS0[23]$/.test(row.case_id) && row.run_id).length,
  probes, no_calculator_isolation: existsSync(isolationPath) ? read(isolationPath).status : null,
  calculator_isolation: existsSync(correctedAssistedIsolationPath) ? read(correctedAssistedIsolationPath).status : null,
  quarantined_calculator_v1_isolation: existsSync(assistedIsolationPath) ? read(assistedIsolationPath).status : null,
  fixture_hashes: inventory(fixtures), runner_hashes: inventory(join(audit, 'runner')), result_hashes: inventory(results),
  evidence_limitations: ['CLI instructions passed in one user turn per independent process', 'No production backend',
    'No banking, tokens, or financial-account access', 'Raw fixture payloads hashed; logs compressed with gzip',
    'Read-only describes Codex policy; isolation relies on disabled external and file-access tools, not an OS deny-read ACL'] });
console.log(JSON.stringify({ byMode, manualUuidRechecks, e2e: e2e.map(({ chain, repeat, case_id, status }) => ({ chain, repeat, case_id, status })),
  metrics: Object.fromEntries(modes.map(([mode]) => [mode, Object.fromEntries(['baseline', 'fresh']
    .map(basis => [basis, llmMetrics[mode][basis].summary]))])) }, null, 2));
