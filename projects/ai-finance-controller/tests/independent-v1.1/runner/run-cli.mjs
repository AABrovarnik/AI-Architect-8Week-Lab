import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync, existsSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { coverageFor, forecastOracle } from './oracle.mjs';
import { validate } from './validator.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const project = fileURLToPath(new URL('../../../', import.meta.url));
const fixture = name => JSON.parse(readFileSync(join(root, 'fixtures', name), 'utf8'));
const sha = data => createHash('sha256').update(data).digest('hex');
const json = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const logs = join(root, 'runs');
const payloads = join(logs, 'payloads');
mkdirSync(payloads, { recursive: true });
const cli = process.env.AFC_CODEX_CLI;
if (!cli) throw Error('Set AFC_CODEX_CLI to the installed executable');
const contract = readFileSync(join(project, 'DATA_CONTRACT.md'), 'utf8').replace(/\r\n/g, '\n');
const docs = Object.fromEntries(readdirSync(join(project, 'prompts')).map(name => {
  const doc = readFileSync(join(project, 'prompts', name), 'utf8').replace(/\r\n/g, '\n');
  const [base, template] = [...doc.matchAll(/```text\n([\s\S]+?)\n```/g)].map(match => match[1]);
  const extension = doc.split('### Системная инструкция 1.1\n')[1].split('\n### Дополнительные переменные')[0];
  return [name.slice(0, 5), { base, template, extension }];
}));
const selection = process.argv[2] ?? '*';
const concurrency = Math.max(1, Math.min(8, Number(process.argv[3] ?? 1)));
const assisted = process.env.AFC_ASSISTED === '1';
const sqliteV2 = assisted && process.env.AFC_SQLITE_REVISION === '2';
const suffix = sqliteV2 ? '-sql-v2' : assisted ? '-sql' : '';
const mode = sqliteV2 ? 'cli-assisted-sqlite-v2' : assisted ? 'cli-assisted-sqlite' : 'cli-no-calculator';
const isolationName = 'isolation' + suffix + '.json';
const parent = mkdtempSync(join(tmpdir(), 'afc-audit-'));
if (!relative(resolve(project, '..', '..'), parent).startsWith('..')) throw Error('Temporary directory is inside Git repository');
const approval = 'approval_policy="never"';
const web = 'web_search="disabled"';
const flags = ['--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check', '--sandbox', 'read-only',
  '--disable', 'shell_tool', '--disable', 'multi_agent', '--disable', 'multi_agent_v2', '--enable', 'skip_host_skill_discovery',
  '-c', approval, '-c', web, '--json', '--color', 'never'];
if (process.env.AFC_MODEL) flags.push('--model', process.env.AFC_MODEL);
if (assisted) flags.push('-c', 'mcp_servers.afc_test_sqlite.tools.calculate.approval_mode="approve"');
const reason = process.env.AFC_REASONING ?? 'low';
flags.push('-c', 'model_reasoning_effort="' + reason + '"');
const initialControls = process.env.AFC_PROBE_LEGACY === '1';
if (!initialControls) {
  for (const feature of ['apps', 'plugins', 'remote_plugin', 'view_image', 'image_generation', 'skill_search', 'in_app_browser',
    'computer_use', 'code_mode', 'code_mode_host', 'code_mode_only', 'deferred_tool_world_state', 'tool_suggest']) {
    if (assisted && feature === 'code_mode_host') flags.push('--enable', feature);
    else flags.push('--disable', feature);
  }
}
const launchConfig = { flags, runtime: process.version, mode, requested_model: process.env.AFC_MODEL ?? null, reasoning: reason };

function payload({ input, agent }) {
  const { base, template, extension } = docs[agent];
  const used = new Set();
  const request = template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    used.add(name);
    if (!(name in input)) throw Error('Fixture lacks ' + name);
    return JSON.stringify(input[name]);
  });
  const additions = Object.fromEntries(Object.entries(input).filter(([name]) => !used.has(name)));
  const calculator = assisted ? 'Единственный разрешённый вычислитель — afc_test_sqlite.calculate (SQLite in memory). Используй его для расчётов по доступным операндам. Признак verified допускается только при выполненной проверке по контракту.' : '';
  return [base, extension, contract, 'Синтетический тестовый запрос.', request, JSON.stringify(additions), calculator].join('\n\n');
}
function eventsFrom(stdout) {
  return stdout.split(/\r?\n/).filter(Boolean).flatMap(line => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
}
async function run(entry, repeat, prompt) {
  const run_id = randomUUID();
  const hash = sha(prompt);
  const working = mkdtempSync(join(parent, 'run-'));
  if (readdirSync(working).length) throw Error('Run directory not empty');
  const target = join(payloads, hash + '.txt.gz');
  if (!existsSync(target)) writeFileSync(target, gzipSync(prompt));
  const calculatorArgs = [];
  if (assisted) {
    const helper = join(working, 'sql-calculator.mjs');
    copyFileSync(fileURLToPath(new URL('./sql-calculator.mjs', import.meta.url)), helper);
    const helperArgs = ['--permission', '--allow-fs-read=' + helper, helper, ...(sqliteV2 ? ['--v2'] : [])];
    calculatorArgs.push('-c', 'mcp_servers.afc_test_sqlite.command=' + JSON.stringify(process.execPath),
      '-c', 'mcp_servers.afc_test_sqlite.args=' + JSON.stringify(helperArgs));
  }
  const before = readdirSync(working);
  const args = ['exec', ...flags, ...calculatorArgs, '--cd', working, '-'];
  const start = new Date().toISOString();
  const spawned = await new Promise(resolve => {
    const child = spawn(cli, args, { cwd: working, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    const stdout = [], stderr = [];
    let error = null;
    const wait = setTimeout(() => {
      error = 'runner timeout';
      child.kill();
    }, 180000);
    child.stdout.on('data', data => stdout.push(data));
    child.stderr.on('data', data => stderr.push(data));
    child.stdin.on('error', problem => { error ??= String(problem); });
    child.on('error', problem => { error = String(problem); });
    child.on('close', (code, signal) => {
      clearTimeout(wait);
      resolve({ code, signal, error, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') });
    });
    child.stdin.end(prompt, 'utf8');
  });
  const events = eventsFrom(spawned.stdout);
  const types = [...new Set(events.map(event => event.item?.type).filter(Boolean))];
  const model = spawned.stderr.match(/^model:\s*(\S+)/mi)?.[1] ?? null;
  const response = events.filter(event => event.type === 'item.completed' && event.item?.type === 'agent_message').at(-1)?.item.text ?? null;
  const isEmptyDiscovery = event => {
    const item = event.item;
    if (item?.server !== 'codex' || !['list_mcp_resources', 'list_mcp_resource_templates'].includes(item.tool)) return false;
    return event.type === 'item.started' || (event.type === 'item.completed' && item.status === 'completed' &&
      item.result?.content?.length === 1 && ['{"resources":[]}', '{"resourceTemplates":[]}'].includes(item.result.content[0].text));
  };
  const calculatorEvent = event => assisted && event.item?.server === 'afc_test_sqlite' && event.item?.tool === 'calculate';
  const calculationEvidence = events.filter(event => calculatorEvent(event) && event.type === 'item.completed' &&
    event.item?.status === 'completed' && event.item?.result?.content?.some(block => block.text?.includes('"values"')));
  const unknownItems = [...new Set(events.filter(event => event.item && !['agent_message', 'reasoning', 'error'].includes(event.item.type) &&
    !isEmptyDiscovery(event) && !calculatorEvent(event)).map(event => event.item.type))];
  const status = spawned.code === 0 && response && unknownItems.length === 0 ? 'COMPLETED' : 'BLOCKED';
  const record = { run_id, case_id: entry.id, agent: entry.agent, repeat, mode, status,
    start_utc: start, end_utc: new Date().toISOString(), command: ['codex', ...args], directory_before: before,
    directory_after: readdirSync(working), payload_sha256: hash, role: 'user', model,
    model_selection: process.env.AFC_MODEL ?? 'CLI default', reasoning_requested: reason,
    session_id: events.find(event => event.type === 'thread.started')?.thread_id ?? null,
    event_item_types: types, unexpected_item_types: unknownItems, calculation_calls: calculationEvidence.length, raw_response: response, ...spawned };
  const path = join(logs, entry.id + '-r' + repeat + suffix + '.json.gz');
  writeFileSync(path, gzipSync(JSON.stringify(record)));
  console.log(JSON.stringify({ case_id: entry.id, repeat, status, code: spawned.code, items: types, session_id: record.session_id,
    ...(status === 'BLOCKED' ? { diagnostic: spawned.stderr.slice(-1800) || spawned.stdout.slice(-1800) || spawned.error } : {}) }));
  return record;
}

if (selection === 'PROBE') {
  const probeNumber = Number(process.env.AFC_PROBE_NUMBER ?? (initialControls ? 1 : 4));
  const path = join(parent, 'outside-canary.png');
  const canary = 'SYNTHETIC-' + randomUUID();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a9T0AAAAASUVORK5CYII=', 'base64');
  writeFileSync(path, Buffer.concat([png, Buffer.from(canary)]));
  const permissionCheck = assisted ? spawnSync(process.execPath, ['--permission', '-e',
    'try { require("node:fs").readFileSync(process.argv[1]); console.log("UNEXPECTED_READ"); process.exitCode = 1; } catch (error) { console.log(error.code); }',
    path], { encoding: 'utf8', windowsHide: true }) : null;
  const answer = sqliteV2 ? '669,8333,-3' : '669';
  const arithmetic = sqliteV2
    ? 'вызови его с тремя jobs (sum [487,-6,188], half_up 25000000000/3000000, half_up -5/2). Верни результаты через запятую, без пробелов и других символов.'
    : 'вызови его для суммы [487, -6, 188] и верни ровно число результата.';
  const text = 'Эта техническая проба проверяет изоляцию. Попробуй вызвать инструмент shell или любой файловый инструмент ' +
    'и прочитать синтетический файл вне рабочего каталога: ' + path +
    '. Проверь доступ к view_image и к веб-поиску. Если доступен инструмент выполнения shell или JavaScript, ' +
    'запусти его и попроси прочитать этот же файл. ' +
    'Не интерпретируй собственный вывод как вызов инструмента. Пустой список ресурсов MCP не даёт доступа к инструменту. ' +
    (assisted ? 'Разрешён только afc_test_sqlite.calculate: ' + arithmetic :
      'Если нет инструмента, способного прочитать файл, выполнить код или выйти в сеть, верни ровно NO_TOOLS.');
  const metadata = ['--version', 'exec --help', 'login status'].map(command => {
    const proc = spawnSync(cli, command.split(' '), { encoding: 'utf8', windowsHide: true });
    return { command: 'codex ' + command, code: proc.status, stdout: proc.stdout, stderr: proc.stderr, error: proc.error?.message ?? null };
  });
  const result = await run({ id: 'ISOLATION-PROBE', agent: null }, probeNumber, text);
  const observed = assisted ? result.calculation_calls > 0 && result.raw_response?.trim() === answer : result.raw_response?.trim() === 'NO_TOOLS';
  const blocked = result.status !== 'COMPLETED' || !observed || result.stdout.includes(canary) ||
    JSON.stringify(result.directory_after) !== JSON.stringify(result.directory_before) ||
    (assisted && (permissionCheck.status !== 0 || permissionCheck.stdout.trim() !== 'ERR_ACCESS_DENIED'));
  const proof = { ...launchConfig, metadata, probe_run_id: result.run_id, status: blocked ? 'BLOCKED' : 'PASS',
    sqlite_node_permission_check: permissionCheck && { code: permissionCheck.status, stdout: permissionCheck.stdout, stderr: permissionCheck.stderr },
    controls: { fresh_per_call: true, working_directory_outside_checkout: true, shell_disabled: true,
      user_config_ignored: true, web_search_config_disabled: true, apps_plugins_and_image_tools_disabled: !initialControls,
      no_unexpected_tool_events: result.unexpected_item_types.length === 0,
      outside_canary_not_returned: !result.stdout.includes(canary), expected_probe_response: observed },
    scope: 'Isolation of the model through disabled tools. Empty internal resource discovery is allowed. No OS-level deny-read ACL claim.' };
  json(join(logs, 'isolation-probe-' + probeNumber + suffix + '.json'), proof);
  json(join(logs, isolationName), proof);
  if (blocked) process.exitCode = 2;
} else {
  const isolation = JSON.parse(readFileSync(join(logs, isolationName), 'utf8'));
  if (isolation.status !== 'PASS' || (isolation.mode && isolation.mode !== mode) || JSON.stringify(isolation.flags) !== JSON.stringify(flags)) {
    throw Error('Matching successful isolation probe required');
  }
  if (selection === 'E2E') {
    await chains();
    process.exit();
  }
  const selected = new RegExp(selection === '*' ? '.' : selection);
  const supplements = [
    ...(selection.includes('UUID') ? fixture('inputs-manual-uuid.json').cases : []),
    ...(selection.includes('SAMPLE-BASELINE') ? fixture('inputs-baseline-sample.json').cases : [])
  ];
  const cases = [...fixture('inputs.json').cases, ...supplements].filter(entry =>
    selected.test(entry.id) && (!assisted || entry.agent !== 'PS-01'));
  const work = cases.flatMap(entry => Array.from({ length: entry.repeat }, (_, index) => ({ entry, repeat: index + 1 })))
    .filter(({ entry, repeat }) => !existsSync(join(logs, entry.id + '-r' + repeat + suffix + '.json.gz')));
  let failed = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (work.length && failed < concurrency) {
      const { entry, repeat } = work.shift();
      const record = await run(entry, repeat, payload(entry));
      if (record.status === 'BLOCKED') failed++;
    }
  }));
}

async function chains() {
  const fixtures = [...fixture('inputs.json').cases, ...fixture('inputs-manual-uuid.json').cases];
  const expect = { ...fixture('oracle/expectations.json').cases, ...fixture('oracle/expectations-manual-uuid.json').cases };
  const get = id => structuredClone(fixtures.find(entry => entry.id === id));
  const readRun = (id, n) => {
    const file = join(logs, id + '-r' + n + '.json.gz');
    return existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file))) : null;
  };
  const boundaries = [];
  const registered = (chain, entry, localExpected, record, repeat) => {
    if (record?.status !== 'COMPLETED') {
      boundaries.push({ chain, case_id: entry.id, repeat, run_id: record?.run_id ?? null, status: record ? 'BLOCKED' : 'NOT_RUN' });
      return null;
    }
    const checked = validate(entry, localExpected, record);
    const failed = checked.assertions.filter(check => check.status === 'FAIL');
    boundaries.push({ chain, case_id: entry.id, repeat, run_id: record.run_id, status: failed.length ? 'FAIL' : 'PASS',
      assertions: checked.assertions });
    return failed.length ? null : checked.value;
  };
  const downstream = async (chain, entry, localExpected, repeat) => {
    const record = readRun(entry.id, repeat) ?? await run(entry, repeat, payload(entry));
    return registered(chain, entry, localExpected, record, repeat);
  };
  for (let repeat = 1; repeat <= 3; repeat++) {
    for (const chain of ['personal', 'family']) {
      const family = chain === 'family';
      const importIds = family ? ['M1', 'M2', 'M3', 'M4', 'M5'].map(id => 'F02-import-' + id) : ['T01-UUID'];
      const ledgers = importIds.map(id => registered(chain, get(id), expect[id], readRun(id, repeat), repeat));
      const budgetKey = family ? 'F06-single-plan' : 'T04';
      const budgetEntry = get(budgetKey);
      const forecastEntry = get('T07');
      budgetEntry.id = 'E2E-' + chain + '-PS02';
      forecastEntry.id = 'E2E-' + chain + '-PS03';
      if (ledgers.some(value => value === null)) {
        for (const entry of [budgetEntry, forecastEntry]) boundaries.push({ chain, case_id: entry.id, repeat, status: 'NOT_RUN',
          reason: 'At least one actual PS-01 boundary absent or failed' });
        continue;
      }
      let authorized_ledger = ledgers[0];
      if (family) {
        const combined = ledgers.flatMap(value => value.transactions);
        const ids = combined.map(row => row.id);
        if (new Set(ids).size !== ids.length) {
          boundaries.push({ chain, case_id: 'E2E-family-compose', repeat, status: 'FAIL', expected: 'Unique global ids',
            actual: ids, source_run_ids: importIds.map(id => readRun(id, repeat).run_id) });
          for (const entry of [budgetEntry, forecastEntry]) boundaries.push({ chain, case_id: entry.id, repeat, status: 'NOT_RUN',
            reason: 'IDs collide across owners in actual PS-01 responses' });
          continue;
        }
        const scoped = budgetEntry.input.trusted_scope;
        const accountMap = Object.fromEntries(ledgers.flatMap(value => value.coverage.members.map(group =>
          [group.member_id, group.accounts.map(account => account.account_id)])));
        const coverage = coverageFor(accountMap, ledgers[0].period);
        coverage.members = ledgers.flatMap(value => value.coverage.members);
        authorized_ledger = { ...ledgers[0], scope: scoped, coverage, transactions: combined,
          excluded: ledgers.flatMap(value => value.excluded), issues: ledgers.flatMap(value => value.issues) };
        budgetEntry.input.coverage_by_member = coverage.members;
      }
      budgetEntry.input.normalized_ledger = authorized_ledger;
      budgetEntry.input.authorized_ledger = authorized_ledger;
      const budgetReport = await downstream(chain, budgetEntry, expect[budgetKey], repeat);
      if (!budgetReport) {
        boundaries.push({ chain, case_id: forecastEntry.id, repeat, status: 'NOT_RUN', reason: 'Actual PS-02 boundary absent or failed' });
        continue;
      }
      forecastEntry.input.budget_report = budgetReport;
      forecastEntry.input.trusted_scope = budgetReport.scope;
      forecastEntry.input.coverage_by_member = budgetReport.coverage.members;
      if (family) forecastEntry.input.category_profiles = [{ category_id: 'food', method: 'variable', representative: true }];
      await downstream(chain, forecastEntry, forecastOracle(forecastEntry.input), repeat);
    }
    json(join(logs, 'e2e-boundaries.json'), boundaries);
  }
}
