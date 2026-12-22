// Release readiness checks for a software change. Rules are local settings for this page.
export function checkRelease(c) {
  const checks = []
  const add = (name, ok, detail) => checks.push({ name, ok, detail })
  const tests = Number(c.testsPassed), total = Number(c.testsTotal)
  add('Tests', total > 0 && tests === total, `${tests} of ${total} passed`)
  add('Security scan', c.scan === 'clean', c.scan === 'clean' ? 'No open findings' : `Scan is ${c.scan}`)
  add('Code review', Number(c.approvals) >= 1 && !c.authorApproved,
    c.authorApproved ? 'Only the author approved' : `${c.approvals} approval${Number(c.approvals) === 1 ? '' : 's'} from another engineer`)
  add('Build matches review', Boolean(c.buildCommit) && c.buildCommit === c.reviewedCommit,
    c.buildCommit === c.reviewedCommit ? `Build ${c.buildCommit} matches the reviewed commit` : `Build ${c.buildCommit || 'none'} differs from reviewed ${c.reviewedCommit}`)
  add('Change record', Boolean(String(c.changeRecord || '').trim()), c.changeRecord ? `Recorded as ${c.changeRecord}` : 'No change record')
  const failed = checks.filter(x => !x.ok)
  return { checks, failed, ready: failed.length === 0 }
}
