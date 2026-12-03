import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { categories, coverageFor, periodFor, sum } from './oracle.mjs';

const root = fileURLToPath(new URL('../fixtures/', import.meta.url));
const raw = JSON.parse(readFileSync(new URL('../../../tests/v1.1/data/2025-12.json', import.meta.url), 'utf8'));
const base = JSON.parse(readFileSync(join(root, 'inputs.json'), 'utf8')).cases.find(row => row.id === 'F02-import-M1').input;
const dictionary = { food: 'магазин', transport: 'проезд', utilities: 'ЖКХ', leisure: 'кино', other: 'прочее' };
const selected = categories.map(category_id => raw.transactions.find(row => row.member_id === 'M1' && row.category_id === category_id &&
  row.account_id === (['transport', 'leisure'].includes(category_id) ? 'M1-cash' : 'M1-bank')));
if (selected.some(row => !row)) throw Error('Representative baseline sample unavailable');
const period = periodFor(raw.month, '31');
const coverage = coverageFor(base.authorized_accounts, period);
const rows = selected.map(row => {
  const cash = row.account_id === 'M1-cash';
  const external_id = cash ? '40000000-0000-4000-8000-' + row.id.slice(1).padStart(12, '0') : row.external_id;
  return { ref: row.id, bank_id: cash ? null : row.external_id, account: row.account_id, account_id: row.account_id,
    date: row.date, known_at: row.known_at, type: row.type, status: 'posted', currency: 'RUB', amount_minor: row.amount_minor,
    description: dictionary[row.category_id], external_id, source_system: row.source_system, member_id: 'M1', family_id: 'F1',
    transfer_pair_id: null, counterparty_member_id: null, budget_scope: 'both' };
});
const id = 'SAMPLE-BASELINE-PS01';
const input = { ...base, period, source_coverage: coverage, coverage_by_account: coverage.members,
  categories: { food: 'Продукты', transport: 'Транспорт', utilities: 'ЖКХ', leisure: 'Досуг', other: 'Прочее' },
  classification_rules: Object.fromEntries(Object.entries(dictionary).map(([category, label]) => [label, category])),
  bank_records: rows.filter(row => row.account === 'M1-bank'), cash_records: rows.filter(row => row.account === 'M1-cash') };
const expected = { status: 'ok', net: sum(selected.map(row => row.amount_minor)),
  confirmed: Object.fromEntries(selected.map(row => [row.id, [row.type, row.amount_minor, row.category_id]])) };
const save = (name, value) => writeFileSync(join(root, name), JSON.stringify(value, null, 2) + '\n');
save('inputs-baseline-sample.json', { synthetic: true, derived_from: 'tests/v1.1/data/2025-12.json',
  cases: [{ id, agent: 'PS-01', repeat: 3, description: 'Выборка реально сохранённых строк из пяти категорий; описания добавлены адаптером из скрытых категорий', input }] });
save('oracle/expectations-baseline-sample.json', { synthetic: true, cases: { [id]: expected } });
