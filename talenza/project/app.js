const byId = id => document.getElementById(id)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 920px)')
const fields = document.querySelectorAll('form input, form select, #submit, #retry, #run, #change')
let worker, pending

function lock(value) {
  for (const field of fields) field.disabled = value
}

function send(message) {
  lock(true)
  worker.postMessage({...message, reduced: motion.matches})
}

function stage(id, text, state = 'waiting', checks = []) {
  const row = byId(id)
  row.dataset.state = state
  row.querySelector('strong').textContent = text
  row.querySelector('ul')?.replaceChildren(...checks.map(([name, ok]) => {
    const item = document.createElement('li')
    item.className = ok ? 'pass' : 'issue'
    item.textContent = (ok ? 'Passed · ' : 'Failed · ') + name
    return item
  }))
}

function clearTrace() {
  for (const step of byId('steps').children) stage(step.id, 'Waiting')
  byId('result').textContent = 'Submit the form to trace the document lookup.'
  byId('result').className = ''
  byId('file').removeAttribute('aria-invalid')
  byId('retry').hidden = byId('log').hidden = true
  byId('log').open = false
  pending = null
}

function clearPipeline() {
  for (const step of byId('stages').children) stage(step.id, 'Waiting')
  byId('release').textContent = ''
}

function submit(retry) {
  const application = pending
  clearTrace()
  byId('calls').textContent = Number(byId('calls').textContent) + 1
  byId('result').textContent = retry ? 'Checking the saved application…' : 'Submitting application…'
  if (retry) {
    byId('retries').textContent = Number(byId('retries').textContent) + 1
    send({kind: 'retry', application})
  } else {
    send({kind: 'submit', file: byId('file').value.trim(), document: byId('document').value,
      stall: byId('mode').value === 'slow'})
  }
  byId('trace').focus({preventScroll: true})
  if (narrow.matches) byId('trace').scrollIntoView({block: 'start'})
}

function showResponse({status, body, count, route, audit}) {
  byId('applications').textContent = count
  const documentName = body.document === 'address' ? 'Proof of address' : 'Proof of identity'
  const messages = {
    invalid: 'Enter a four-digit file number. The service received no application.',
    denied: 'You don’t have access to this file. Choose a file assigned to you.',
    timeout: 'Lookup timed out. The document status is unknown. Retry without resubmitting.',
    found: documentName + ' is on file. No need to request it again.',
    missing: documentName + ' is missing. Ask the applicant for this document.'
  }
  if (body.result === 'invalid') byId('file').setAttribute('aria-invalid', 'true')
  if (body.result === 'timeout') {
    pending = body.application
    byId('retry').hidden = false
  }
  for (const step of byId('steps').children) {
    if (step.dataset.state === 'waiting') stage(step.id, 'Skipped')
  }
  const outcome = status >= 400 ? 'issue' : 'pass'
  stage('screen', 'HTTP ' + status, outcome)
  byId('result').className = outcome
  byId('result').textContent = messages[body.result]
  byId('log').hidden = false
  byId('payload').textContent = route + '\nHTTP ' + status + '\n' + JSON.stringify(body, null, 2)
  const event = document.createElement('li')
  event.textContent = ['Call ' + byId('calls').textContent, audit.method, audit.status, audit.result,
    'Build ' + audit.build].join(' · ')
  byId('audit').prepend(event)
}

function onResult({data}) {
  if (data.kind === 'stage') {
    stage(data.id, data.text, data.state, data.checks)
    return
  }
  if (data.kind === 'response') showResponse(data)
  if (data.kind === 'release') {
    byId('version').textContent = data.version
    byId('release').className = data.passed ? 'pass' : 'issue'
    byId('release').textContent = data.passed
      ? 'All six checks passed. Build ' + data.version + ' now handles requests in this tab.'
      : 'Release blocked. Build ' + data.version + ' stays active.'
  }
  if (data.kind === 'error') return showError()
  lock(false)
}

function showError() {
  byId('error').hidden = false
  byId('error').textContent = 'The local service stopped. Select Reset all to restart it.'
  lock(true)
  byId('error').scrollIntoView({block: 'nearest'})
}

function reset() {
  worker?.terminate()
  byId('entry').reset()
  byId('change').selectedIndex = 0
  byId('audit').replaceChildren()
  byId('error').hidden = true
  for (const id of ['applications', 'calls', 'retries']) byId(id).textContent = '0'
  byId('version').textContent = '1'
  clearTrace()
  clearPipeline()
  byId('guide').open = false
  lock(false)
  worker = new Worker(new URL('./repo/worker.mjs', import.meta.url), {type: 'module'})
  worker.onmessage = onResult
  worker.onerror = showError
}

byId('reset').onclick = reset
byId('entry').oninput = clearTrace
byId('entry').onsubmit = event => {
  event.preventDefault()
  submit(false)
}
byId('retry').onclick = () => submit(true)
byId('back').onclick = () => byId('file').focus()
byId('change').onchange = clearPipeline
byId('run').onclick = () => {
  clearPipeline()
  byId('release').className = ''
  byId('release').textContent = 'Checking the proposed change…'
  send({kind: 'release', change: byId('change').value})
  if (narrow.matches) byId('run').scrollIntoView({block: 'start'})
}
reset()
