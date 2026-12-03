// Independent oracle. All money and intermediate ratios use integer arithmetic.
export const categories = ['food', 'transport', 'utilities', 'leisure', 'other'];
export const members = ['M1', 'M2', 'M3', 'M4', 'M5'];
export const factors = { low: 0.8, base: 1, high: 1.2 };
export const sum = values => values.reduce((a, b) => a + b, 0);
export const net = (rows, category) => sum(rows.filter(row =>
  row.status === 'confirmed' && (category === undefined || row.category_id === category)
).map(row => row.type === 'expense' ? row.amount_minor : row.type === 'refund' ? -row.amount_minor : 0));
const safe = value => {
  const result = Number(value);
  if (!Number.isSafeInteger(result)) throw Error('Unsafe money value');
  return result;
};
export function halfUp(numerator, denominator) {
  if (denominator <= 0n) throw Error('Invalid denominator');
  const magnitude = numerator < 0n ? -numerator : numerator;
  const rounded = (2n * magnitude + denominator) / (2n * denominator);
  return safe(numerator < 0n ? -rounded : rounded);
}
export const execution = (actual, plan) => plan > 0 ? halfUp(BigInt(actual) * 10000n, BigInt(plan)) / 100 : null;
const difference = (a, b) => a === null || b === null ? null : a - b;
const completeSum = values => values.includes(null) ? null : sum(values);
const dayIndex = date => Date.parse(date + 'T00:00:00Z') / 86400000;
export function periodFor(month, day = '20') {
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
  return { start: month + '-01', end, as_of: month + '-' + day };
}
export const scopeFor = (ids = members, kind = 'family') => ({ family_id: 'F1', kind, member_ids: ids });
export function coverageFor(accountMap, period, gaps = {}) {
  const groups = Object.entries(accountMap).map(([member_id, ids]) => {
    const accounts = ids.map(account_id => ({ account_id, covered_from: period.start, covered_through: period.as_of,
      updated_at: period.as_of + 'T21:00:00Z', ...gaps[account_id] }));
    return { member_id, accounts, complete: accounts.every(a => a.covered_from && a.covered_from <= period.start && a.covered_through >= period.as_of) };
  });
  const accounts = groups.flatMap(group => group.accounts);
  const missing = accounts.filter(a => !a.covered_from || a.covered_from > period.start || a.covered_through < period.as_of).map(a => a.account_id);
  return { complete: missing.length === 0, accounts: accounts.filter(a => !missing.includes(a.account_id)).map(a => a.account_id), missing, members: groups };
}
export function budgetOracle({ normalized_ledger: ledger, budget, plan_to_date }) {
  const issues = [];
  const plans = new Map(budget.map(row => [row.category_id, row.plan_minor]));
  const schedule = new Map((plan_to_date ?? []).map(row => [row.category_id, row.plan_to_date_minor]));
  const observed = ledger.transactions.filter(row => row.date >= ledger.period.start && row.date <= ledger.period.as_of &&
    (row.known_at ?? row.date) <= ledger.period.as_of && row.status === 'confirmed' && ['expense', 'refund'].includes(row.type));
  const ids = new Set([...plans.keys(), ...observed.map(row => row.category_id)]);
  const rows = [...ids].map(category_id => {
    const actual_minor = net(observed, category_id);
    const plan_minor = plans.get(category_id) ?? null;
    const plan_to_date_minor = schedule.get(category_id) ?? null;
    return { category_id, plan_minor, plan_to_date_minor, actual_minor,
      variance_to_date_minor: difference(actual_minor, plan_to_date_minor),
      remaining_minor: difference(plan_minor, actual_minor), execution_pct: execution(actual_minor, plan_minor) };
  });
  const totals = Object.fromEntries(['plan_minor', 'plan_to_date_minor', 'actual_minor', 'variance_to_date_minor', 'remaining_minor']
    .map(key => [key, completeSum(rows.map(row => row[key]))]));
  totals.execution_pct = execution(totals.actual_minor, totals.plan_minor);
  return { schema_version: '1.1', status: ledger.status, period: ledger.period, currency: ledger.currency, scope: ledger.scope,
    coverage: ledger.coverage, calculation_status: 'unverified', rows, totals, issues };
}
function asFraction(value) {
  const [whole, decimal = ''] = String(value).split('.');
  return [BigInt(whole + decimal), 10n ** BigInt(decimal.length)];
}
export function forecastOracle({ budget_report: report, category_profiles: profiles, future_commitments: commitments, scenario_factors, allow_partial }) {
  const { period, scope, coverage, currency } = report;
  const elapsed = BigInt(1 + dayIndex(period.as_of) - dayIndex(period.start));
  const remaining = BigInt(dayIndex(period.end) - dayIndex(period.as_of));
  const validFactors = Object.values(scenario_factors).every(x => typeof x === 'number' && Number.isFinite(x)) &&
    scenario_factors.low >= 0 && scenario_factors.low <= 1 && scenario_factors.base === 1 && scenario_factors.high >= 1;
  const blocked = !validFactors || report.status === 'blocked' || (report.status === 'partial' && !allow_partial) || currency !== 'RUB';
  const rows = report.rows.map(({ category_id, actual_minor, plan_minor }) => {
    const profile = profiles.find(row => row.category_id === category_id);
    const method = profile?.method ?? null;
    const variable = method === 'fixed' ? 0 : method === 'mixed' ? profile.variable_actual_minor : actual_minor;
    const fixed = method === 'variable' ? 0 : sum(commitments.items.filter(row => row.category_id === category_id &&
      row.known_at <= period.as_of && row.due_date <= period.end && row.status === 'unpaid').map(row => row.amount_minor));
    const canForecast = ['variable', 'mixed', 'fixed'].includes(method) &&
      (method === 'fixed' || (profile.representative === true && Number.isSafeInteger(variable) && variable >= 0)) &&
      (method === 'variable' || commitments.complete);
    const scenarios = Object.fromEntries(['low', 'base', 'high'].map(scenario => {
      let value = null;
      if (!blocked && remaining === 0n && report.status === 'ok') value = actual_minor;
      else if (!blocked && canForecast) {
        const [multiplier, divisor] = asFraction(scenario_factors[scenario]);
        const denominator = elapsed * divisor;
        value = halfUp(BigInt(actual_minor + fixed) * denominator + BigInt(variable) * remaining * multiplier, denominator);
      }
      return ['forecast_' + scenario + '_minor', value];
    }));
    const variance_base_minor = difference(scenarios.forecast_base_minor, plan_minor);
    return { category_id, actual_minor, plan_minor, ...scenarios, variance_base_minor,
      risk: variance_base_minor === null ? 'uncertain' : variance_base_minor > 0 ? 'over_budget' : 'within_budget', method };
  });
  const totals = Object.fromEntries(['plan_minor', 'actual_minor', 'forecast_low_minor', 'forecast_base_minor',
    'forecast_high_minor', 'variance_base_minor'].map(key => [key, blocked && rows.length === 0 ? null : completeSum(rows.map(row => row[key]))]));
  return { schema_version: '1.1', status: blocked ? 'blocked' : report.status, period, scope, coverage, currency,
    calculation_status: blocked ? 'not_performed' : 'unverified', rows, totals };
}
export function metrics(rows, planned = rows.length) {
  const ratio = (numerator, denominator, scale = 100) => denominator ? scale * numerator / denominator : null;
  const errors = rows.map(row => row.base - row.actual);
  const intentionalScale = sum(rows.map(row => Math.abs(row.actual)));
  const tp = rows.filter(row => row.base > row.plan && row.actual > row.plan).length;
  const fp = rows.filter(row => row.base > row.plan && row.actual <= row.plan).length;
  const fn = rows.filter(row => row.base <= row.plan && row.actual > row.plan).length;
  return { n: rows.length, planned, forecast_coverage_pct: ratio(rows.length, planned),
    wape_pct: ratio(sum(errors.map(Math.abs)), intentionalScale), mae_minor: ratio(sum(errors.map(Math.abs)), rows.length, 1),
    bias_pct: ratio(sum(errors), intentionalScale),
    interval_coverage_pct: ratio(rows.filter(row => row.low <= row.actual && row.actual <= row.high).length, rows.length),
    tp, fp, fn, recall_pct: ratio(tp, tp + fn), precision_pct: ratio(tp, tp + fp) };
}
