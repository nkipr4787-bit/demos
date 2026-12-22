// The same Fetch handler runs in a browser worker and in the Node.js checks.
const documents = new Map([
  ['1042', ['address']],
  ['5173', ['identity']],
  ['2086', ['identity', 'address']]
])
const allowed = new Set(['1042', '5173'])
export const initialBuild = Object.freeze({version: 1, timeoutAsEmpty: false, logFile: false})

export function submission(file, document) {
  return new Request('https://desk.invalid/applications', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({file, document})
  })
}

export function lookup(application) {
  return new Request('https://desk.invalid/applications/' + application + '/document')
}

function valid(body) {
  return body && Object.keys(body).length === 2 &&
    typeof body.file === 'string' && /^[0-9]{4}$/.test(body.file) &&
    ['identity', 'address'].includes(body.document)
}

// A stalled read expires at the service deadline. A completed read can be empty.
function readPlatform(record, stall, deadline) {
  if (stall) return new Promise(resolve => setTimeout(() => resolve('timeout'), deadline))
  return documents.get(record.file).includes(record.document) ? 'found' : 'missing'
}

export function createService({deadline = 650, build = initialBuild} = {}) {
  const records = new Map()
  const byKey = new Map()
  const audit = []
  let active = build

  async function handle(request, {stall = false, stage = async () => {}} = {}) {
    const policy = active
    const path = new URL(request.url).pathname
    const retry = request.method === 'GET' && path.match(/^\/applications\/(A-\d{3,})\/document$/)
    let record
    function reply(status, result) {
      const data = {result, build: policy.version}
      if (record) {
        data.application = record.id
        data.document = record.document
      }
      const event = {method: request.method, status, result, build: policy.version}
      if (record && policy.logFile) event.file = record.file
      audit.push(event)
      return Response.json(data, {status, headers: {'Cache-Control': 'no-store'}})
    }

    await stage('api', 'Validating')
    let body
    if (!retry) {
      if (request.method !== 'POST' || path !== '/applications') {
        await stage('api', 'Unknown route', 'issue')
        return reply(404, 'unknown')
      }
      if (request.headers.get('content-type')?.split(';')[0].trim() === 'application/json') {
        body = await request.json().catch(() => null)
      }
      if (!valid(body)) {
        await stage('api', 'Rejected', 'issue')
        return reply(400, 'invalid')
      }
    }
    await stage('api', 'Valid', 'pass')
    await stage('service', 'Checking access')
    const previous = retry ? records.get(retry[1]) : null
    if (!allowed.has(retry ? previous?.file : body.file)) {
      await stage('service', 'Access denied', 'issue')
      return reply(403, 'denied')
    }
    // Reserve the key before any further await so overlapping requests reuse it.
    const key = retry ? null : body.file + '/' + body.document
    record = retry ? previous : byKey.get(key)
    const reused = Boolean(record)
    if (!record) {
      const id = 'A-' + String(records.size + 1).padStart(3, '0')
      record = {id, file: body.file, document: body.document}
      records.set(id, record)
      byKey.set(key, record)
    }
    await stage('service', (reused ? 'Reused ' : 'Saved ') + record.id, 'pass')
    await stage('platform', 'Looking up file')
    const result = await readPlatform(record, stall, deadline)
    if (result === 'timeout') {
      await stage('platform', 'Timed out', 'issue')
      return policy.timeoutAsEmpty ? reply(200, 'missing') : reply(504, 'timeout')
    }
    await stage('platform', result === 'found' ? 'File found' : 'No match', 'pass')
    return reply(200, result)
  }
  return {
    handle,
    get count() { return records.size },
    get audit() { return audit.slice() },
    get version() { return active.version },
    install(candidate) { active = candidate }
  }
}
