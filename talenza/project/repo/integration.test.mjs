import test from 'node:test'
import assert from 'node:assert/strict'
import {createService, lookup, submission} from './integration.mjs'
import {runPipeline} from './pipeline.mjs'

test('a stalled read is unknown until a retry succeeds on the same application', async () => {
  const desk = createService({deadline: 5})
  const trace = []
  const reply = await desk.handle(submission('1042', 'address'), {
    stall: true, stage: (id, text, state) => { if (state) trace.push([id, state]) }
  })
  assert.deepEqual(trace, [['api', 'pass'], ['service', 'pass'], ['platform', 'issue']])
  assert.equal(reply.status, 504)
  assert.equal(reply.headers.get('cache-control'), 'no-store')
  const body = await reply.json()
  assert.equal(body.result, 'timeout')
  const retry = await desk.handle(lookup(body.application))
  assert.equal(retry.status, 200)
  assert.deepEqual(await retry.json(), {...body, result: 'found'})
  assert.equal(desk.count, 1)
  assert.deepEqual(desk.audit.map(e => e.status), [504, 200])
  assert.ok(!JSON.stringify(desk.audit).includes('1042'))
})

test('an empty response is conclusive and depends on both inputs', async () => {
  const desk = createService()
  for (const [file, doc, expected] of [
    ['1042', 'identity', 'missing'], ['5173', 'identity', 'found'], ['5173', 'address', 'missing']
  ]) {
    const res = await desk.handle(submission(file, doc))
    assert.equal(res.status, 200)
    assert.equal((await res.json()).result, expected)
  }
  assert.equal(desk.count, 3)
})

test('concurrent submissions reuse one application', async () => {
  const desk = createService()
  const results = await Promise.all(Array.from({length: 6}, async () =>
    (await desk.handle(submission('5173', 'identity'))).json()))
  assert.equal(desk.count, 1)
  assert.ok(results.every(r => r.application === 'A-001' && r.result === 'found'))
})

test('bad input stops at API validation', async () => {
  const desk = createService()
  const valid = submission('1042', 'address')
  const headers = valid.headers
  for (const request of [
    submission('', 'address'), submission(1042, 'address'), submission('104A', 'address'),
    submission('1042', 'other'), submission('1042', ['identity']),
    new Request(valid.url, {method: 'POST', body: '{', headers}),
    new Request(valid.url, {method: 'POST', body: JSON.stringify({file:'1042', document:'address'})}),
    new Request(valid.url, {method: 'POST', body: JSON.stringify({file:'1042', document:'address', extra:true}), headers})
  ]) {
    const ids = []
    const res = await desk.handle(request, {stage: id => ids.push(id)})
    assert.equal(res.status, 400)
    assert.deepEqual(ids, ['api', 'api'])
  }
  assert.equal(desk.count, 0)
  assert.equal((await desk.handle(new Request(valid.url))).status, 404)
})

test('access checks run before any write or platform read', async () => {
  const desk = createService()
  for (const request of [submission('2086', 'identity'), submission('9999', 'address'), lookup('A-999')]) {
    const ids = []
    const res = await desk.handle(request, {stage: id => ids.push(id)})
    assert.equal(res.status, 403)
    assert.deepEqual(await res.json(), {result: 'denied', build: 1})
    assert.ok(!ids.includes('platform'))
  }
  assert.equal(desk.count, 0)
})

for (const [change, failed] of [['safe', null], ['empty', 'tests'], ['verbose', 'security']]) {
  test('release decision for ' + change, async () => {
    const desk = createService({deadline: 5})
    const first = await desk.handle(submission('1042', 'address'), {stall: true})
    const {application} = await first.json()
    const stages = new Map()
    const result = await runPipeline(desk, change, (id, text, state, checks) => {
      stages.set(id, {text, state, checks})
    })
    assert.deepEqual([...stages.keys()], ['build', 'tests', 'security', 'deploy'])
    for (const name of ['tests', 'security']) {
      assert.equal(stages.get(name).checks.length, 3)
      assert.equal(stages.get(name).state, name === failed ? 'issue' : 'pass')
    }
    assert.equal(result.passed, !failed)
    assert.equal(desk.version, failed ? 1 : 2)
    assert.equal(desk.count, 1)
    assert.equal(desk.audit.length, 1)
    const retry = await desk.handle(lookup(application))
    assert.deepEqual(await retry.json(), {application, document: 'address', result: 'found', build: desk.version})
    assert.equal((await desk.handle(submission('1042', 'address'), {stall: true})).status, 504)
    assert.ok(!JSON.stringify(desk.audit).includes('1042'))
  })
}
