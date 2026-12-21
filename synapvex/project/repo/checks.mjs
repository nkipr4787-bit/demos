import { createApi, requestFor, outcomes } from './refunds.mjs';

// Each run starts with a fresh database so no test requests enter the visitor's log.
export async function runTests(SQL, schema) {
  const api = createApi(SQL, schema);
  const base = { order_id: 1042, days: 30, completed: 8, certificate: false };
  const cases = [
    ['Day 30, exactly 80%', {}, 'within'],
    ['One more lesson', { completed: 9 }, 'outside'],
    ['Day 31', { days: 31 }, 'outside'],
    ['Certificate issued', { certificate: true }, 'outside'],
    ['No lessons taken', { days: 0, completed: 0 }, 'within'],
    ['Too many lessons', { completed: 11 }, 422],
    ['Missing purchase', { order_id: 9999 }, 404]
  ];
  try {
    const results = [];
    for (const [name, change, expected] of cases) {
      const response = await api.handle(requestFor('refund-checks', { ...base, ...change }));
      const data = await response.json();
      const actual = response.status === 201 ? data.outcome : response.status;
      results.push({ name, expected: outcomes[expected] || expected, actual: outcomes[actual] || actual,
        pass: actual === expected });
    }
    const log = await (await api.handle(requestFor('refund-checks'))).json();
    const expectedRows = cases.filter(([, , expected]) => typeof expected === 'string').reverse();
    const pass = log.length === expectedRows.length && expectedRows.every(([, change, outcome], i) => {
      const input = { ...base, ...change };
      return log[i].outcome === outcome && log[i].id === log.length - i &&
        Object.keys(input).every(key => input[key] === log[i][key]);
    });
    results.push({ name: 'SQL audit log', expected: '5 matching rows',
      actual: pass ? '5 matching rows' : 'Mismatch', pass });
    return results;
  } finally {
    api.close();
  }
}
