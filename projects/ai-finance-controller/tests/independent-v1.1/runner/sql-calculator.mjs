// An MCP stdio service exposing only parameterized, in-memory SQLite arithmetic.
import { createInterface } from 'node:readline';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
const sums = db.prepare('SELECT coalesce(sum(value), 0) AS result FROM json_each(?)');
const round = db.prepare('SELECT sign(?1) * ((2 * abs(?1) + ?2) / (2 * ?2)) AS result');
const integerBindings = process.argv.includes('--v2');
function calculate(jobs) {
  if (!Array.isArray(jobs) || !jobs.length || jobs.length > 150) throw Error('Expected 1–150 jobs');
  const boundedInteger = n => Number.isSafeInteger(n) && Math.abs(n) <= 10 ** 14;
  return jobs.map(job => {
    if (job.op === 'sum' && Array.isArray(job.values) && job.values.length <= 256 && job.values.every(boundedInteger)) {
      return sums.get(JSON.stringify(job.values)).result;
    }
    if (job.op === 'half_up' && boundedInteger(job.numerator) && boundedInteger(job.denominator) && job.denominator > 0) {
      // Node SQLite binds Number as REAL and BigInt as INTEGER. Keep the first mode reproducible.
      const bind = integerBindings ? BigInt : Number;
      return round.get({ '?1': bind(job.numerator), '?2': bind(job.denominator) }).result;
    }
    throw Error('Invalid arithmetic job');
  });
}
const tool = { name: 'calculate',
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  description: 'Deterministic SQLite arithmetic on provided integers. Batch jobs. sum adds signed values. half_up returns numerator / denominator rounded to the nearest integer with halves away from zero. For percentages supply numerator=actual_minor*10000, denominator=plan_minor and divide output by 100. Sends no data outside this process.',
  inputSchema: { type: 'object', required: ['jobs'], additionalProperties: false, properties: { jobs: {
    type: 'array', items: { type: 'object', required: ['op'], properties: { op: { enum: ['sum', 'half_up'] },
      numerator: { type: 'integer' }, denominator: { type: 'integer' }, values: { type: 'array', items: { type: 'integer' } } } }
  } } } };
const lists = { 'resources/list': { resources: [] }, 'resources/templates/list': { resourceTemplates: [] }, 'prompts/list': { prompts: [] } };
const lineInput = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lineInput) {
  let request;
  try {
    request = JSON.parse(line);
    if (!Object.hasOwn(request, 'id')) continue;
    let result;
    if (request.method === 'initialize') {
      result = { protocolVersion: request.params.protocolVersion, capabilities: { tools: {} },
        serverInfo: { name: 'afc-test-sqlite', version: integerBindings ? '1.1.0' : '1.0.0' } };
    } else if (request.method === 'tools/list') result = { tools: [tool] };
    else if (request.method === 'tools/call' && request.params?.name === tool.name) {
      try {
        result = { content: [{ type: 'text', text: JSON.stringify({ values: calculate(request.params.arguments.jobs) }) }] };
      } catch (error) {
        result = { isError: true, content: [{ type: 'text', text: error.message }] };
      }
    } else if (request.method === 'ping') result = {};
    else if (Object.hasOwn(lists, request.method)) result = lists[request.method];
    else throw Error('Unsupported procedure');
    console.log(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }));
  } catch (error) {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: request?.id ?? null, error: { code: -32600, message: error.message } }));
  }
}
