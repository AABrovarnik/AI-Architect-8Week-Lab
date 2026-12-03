import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const fixtures = fileURLToPath(new URL('../fixtures/', import.meta.url));
const from = JSON.parse(readFileSync(join(fixtures, 'inputs.json'), 'utf8'));
const expected = JSON.parse(readFileSync(join(fixtures, 'oracle', 'expectations.json'), 'utf8'));
const selected = from.cases.filter(row => row.agent === 'PS-01' && row.input.cash_records?.length);
function sourceUuid(row) {
  const bytes = createHash('sha256').update(['AFC-v1.1-synthetic-cash', row.family_id, row.member_id, row.account_id, row.ref].join('/'))
    .digest('hex');
  return [bytes.slice(0, 8), bytes.slice(8, 12), '4' + bytes.slice(13, 16), '8' + bytes.slice(17, 20), bytes.slice(20, 32)].join('-');
}
const cases = selected.map(row => {
  const copy = structuredClone(row);
  copy.id += '-UUID';
  copy.description += '. Контрольный повтор с валидным устойчивым UUID ручного источника';
  copy.input.cash_records = copy.input.cash_records.map(record => ({ ...record, bank_id: null, external_id: sourceUuid(record) }));
  return copy;
});
const save = (path, data) => writeFileSync(join(fixtures, path), JSON.stringify(data, null, 2) + '\n');
save('inputs-manual-uuid.json', { synthetic: true, frozen_reason: 'First T02 runs declined non-UUID manual source IDs', cases });
save('oracle/expectations-manual-uuid.json', { synthetic: true,
  cases: Object.fromEntries(selected.map(row => [row.id + '-UUID', expected.cases[row.id]])) });
