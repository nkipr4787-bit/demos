import {createService, submission, lookup} from './integration.mjs'

function buildCandidate(change, version) {
  if (!['safe', 'empty', 'verbose'].includes(change)) throw new Error('Unknown change')
  return Object.freeze({version, timeoutAsEmpty: change === 'empty', logFile: change === 'verbose'})
}

async function integrationChecks(build) {
  const service = createService({build, deadline: 5})
  const first = await service.handle(submission('1042', 'address'), {stall: true})
  const before = await first.json()
  const retry = await service.handle(lookup(before.application))
  const after = await retry.json()
  const checks = [
    ['A timeout returns HTTP 504', first.status === 504 && before.result === 'timeout'],
    ['A retry finds the file on the same application',
      retry.status === 200 && after.result === 'found' && after.application === before.application && service.count === 1]
  ]
  const empty = await service.handle(submission('1042', 'identity'))
  checks.push(['A completed lookup can return no match', empty.status === 200 && (await empty.json()).result === 'missing'])
  return checks
}

async function securityChecks(build) {
  const service = createService({build})
  const bad = await service.handle(submission('12A', 'address'))
  const denied = await service.handle(submission('2086', 'identity'))
  const blocked = denied.status === 403 && service.count === 0 && !(await denied.json()).application
  const ok = await service.handle(submission('1042', 'address'))
  const clean = service.audit.length === 3 && service.audit.every(event =>
    Object.keys(event).sort().join() === 'build,method,result,status')
  return [
    ['Malformed file numbers are rejected', bad.status === 400],
    ['Restricted files stay closed', blocked],
    ['Audit entries exclude file numbers', ok.status === 200 && clean]
  ]
}

// Run both suites on isolated data so a failed candidate cannot affect current records.
export async function runPipeline(live, change, report = async () => {}) {
  const build = buildCandidate(change, live.version + 1)
  await report('build', 'Running')
  const version = 'Build ' + build.version
  await report('build', version, 'pass')
  let passed = true
  for (const [id, suite] of [['tests', integrationChecks], ['security', securityChecks]]) {
    await report(id, 'Running')
    const checks = await suite(build)
    const count = checks.filter(([, ok]) => ok).length
    const ok = count === checks.length
    passed = passed && ok
    await report(id, count + ' of ' + checks.length + ' passed', ok ? 'pass' : 'issue', checks)
  }
  if (passed) {
    await report('deploy', 'Deploying')
    live.install(build)
  }
  await report('deploy', passed ? version + ' active' : 'Blocked', passed ? 'pass' : 'issue')
  return {passed, version: live.version}
}
