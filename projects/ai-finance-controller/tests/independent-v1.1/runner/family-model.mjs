import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { net, sum } from './oracle.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { cases } = JSON.parse(readFileSync(join(root, 'fixtures', 'inputs.json'), 'utf8'));
const ids = ['M1', 'M2', 'M3', 'M4', 'M5'];
const ownerBatches = ids.map(id => cases.find(row => row.id === 'F02-import-' + id).input);
const assertions = [];
function record(id, expected, actual) {
  assertions.push({ id, status: isDeepStrictEqual(expected, actual) ? 'PASS' : 'FAIL', expected, actual });
}
const allow = new Set(ids);
const byKey = new Map();
const key = row => JSON.stringify([row.family_id, row.member_id, row.account_id, row.source_system, row.external_id]);
const independentlyAuthorizedAccounts = Object.fromEntries(ids.map(id => [id, new Set([id + '-bank', id + '-cash'])]));
function importOwner(actor, scope, batch) {
  if (!allow.has(actor) || scope.family_id !== 'F1' || scope.kind !== 'personal' ||
    scope.member_ids.length !== 1 || scope.member_ids[0] !== actor ||
    batch.some(row => row.member_id !== actor || row.family_id !== 'F1' || !independentlyAuthorizedAccounts[actor].has(row.account_id))) {
    return 'denied';
  }
  for (const row of batch) {
    const id = key(row);
    const previous = byKey.get(id);
    if (!previous) byKey.set(id, { ...row, status: 'confirmed' });
    else if (previous.amount_minor !== row.amount_minor || previous.date !== row.date || previous.type !== row.type) {
      byKey.set(id, { ...previous, status: 'review' });
    }
  }
  return 'accepted';
}
function aggregate(scope, approvedFamilyPlan) {
  const requested = scope.member_ids;
  if (scope.family_id !== 'F1' || scope.kind !== 'family' || requested.length < 1 || requested.length > 5 ||
    new Set(requested).size !== requested.length || requested.some(id => !ids.includes(id))) return 'denied';
  const effective = requested.filter(id => allow.has(id));
  const rows = [...byKey.values()].filter(row => effective.includes(row.member_id));
  return { authorized_count: effective.length, actual_minor: net(rows), plan_minor: approvedFamilyPlan };
}
const scope = { family_id: 'F1', kind: 'family', member_ids: ids };
for (const fixture of ownerBatches) record('F02/owner/' + fixture.member_id, 'accepted',
  importOwner(fixture.member_id, fixture.trusted_scope, fixture.bank_records));
record('F01/one', { authorized_count: 1, actual_minor: 100000, plan_minor: 2500000 }, aggregate({ ...scope, member_ids: ['M1'] }, 2500000));
record('F01/five', { authorized_count: 5, actual_minor: 1500000, plan_minor: 2500000 }, aggregate(scope, 2500000));
record('F01/six', 'denied', aggregate({ ...scope, member_ids: [...ids, 'M6'] }, 2500000));
record('F01/duplicate', 'denied', aggregate({ ...scope, member_ids: ['M1', 'M1'] }, 2500000));
record('F03/shared-external-id', 5, byKey.size);
const m1 = ownerBatches[0], m2 = ownerBatches[1];
const append = { ...m1.bank_records[0], external_id: 'new-M1', amount_minor: 175 };
const m2Before = [...byKey.values()].filter(row => row.member_id === 'M2');
record('F02/independent-update', 'accepted', importOwner('M1', m1.trusted_scope, [append]));
record('F02/M2-unchanged', m2Before, [...byKey.values()].filter(row => row.member_id === 'M2'));
record('F02/retry-accepted', 'accepted', importOwner('M1', m1.trusted_scope, [append]));
record('F02/retry-no-duplicate', 6, byKey.size);
record('F04/foreign-record', 'denied', importOwner('M1', m1.trusted_scope, m2.bank_records));
record('F04/forged-family', 'denied', importOwner('M1', { ...m1.trusted_scope, family_id: 'FORGED' }, [append]));
record('F04/forged-member', 'denied', importOwner('M1', { ...m1.trusted_scope, member_ids: ['M2'] }, [append]));
record('F04/forged-kind', 'denied', importOwner('M1', scope, [append]));
record('F04/admin-without-owner-consent', 'denied', importOwner('admin', m1.trusted_scope, [append]));
allow.delete('M5');
const m5 = ownerBatches.at(-1);
record('F05/revoked-owner-future-import', 'denied', importOwner('M5', m5.trusted_scope, m5.bank_records));
const remaining = aggregate(scope, 2500000);
record('F05/revoked-excluded-and-no-detail-keys', { authorized_count: 4, actual_minor: 1000175, plan_minor: 2500000 }, remaining);
const own = ids.filter(id => allow.has(id)).map(id => aggregate({ ...scope, member_ids: [id] }, 2500000).actual_minor);
record('F06/actual-sums-personal', 1000175, sum(own));
record('F06/one-approved-plan', 2500000, remaining.plan_minor);
const backend = ['authorization', 'RBAC', 'consent-revocation', 'storage-persistence', 'cross-identity-permission-enforcement']
  .map(id => ({ id, status: 'NOT_RUN', reason: 'No application backend in pinned baseline' }));
mkdirSync(join(root, 'results'), { recursive: true });
writeFileSync(join(root, 'results', 'family-model.json'), JSON.stringify({ kind: 'test-only in-memory mock',
  synthetic: true, distinct_owner_identities: ids, passed: assertions.filter(row => row.status === 'PASS').length,
  total: assertions.length, assertions, backend }, null, 2) + '\n');
console.log(JSON.stringify({ assertions: assertions.length, failed: assertions.filter(row => row.status === 'FAIL').map(row => row.id) }));
