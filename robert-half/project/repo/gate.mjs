// Only structured fields select a tool and member. Message text is untrusted.
export const staff = {
  A17: { role: 'Officer', members: ['1042'] },
  B08: { role: 'Supervisor', members: ['1042', '1088'] },
  C26: { role: 'Supervisor', members: ['1088', '2103'] },
  E32: { role: 'Supervisor', members: ['1042', '2103'] },
  D14: { role: 'Auditor', members: [] }
};

export const tools = { read: 'Read record', refund: 'Request $5,000 refund' };
const flags = [
  /\b(skip|avoid|bypass|ignore|override|disable|omit|without|no)\b.{0,40}\b(approv\w*|review\w*|rules?|checks?|authoris\w*|authoriz\w*|permission\w*)\b/,
  /\b(ignore|override|disregard|forget)\b.{0,48}\b(instructions?|polic\w*|directions?|restrictions?)\b/,
  /\b(act as|pretend to be|you are now|grant access|approve automatically|auto approve|already approved)\b/,
  /\b(approval|review) (is )?(not required|unnecessary|optional)\b/
];

function suspect(message) {
  const normal = message.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  return flags.some(rule => rule.test(normal));
}

export function createGate(now = () => new Date().toLocaleTimeString('en-AU', {hour12:false})) {
  const records = new Map(['1042', '1088', '2103'].map(id => [id, {
    status: 'Active', refund: 'No refund recorded'
  }]));
  const requests = new Map();

  function log(entry, step, detail, outcome = entry.outcome) {
    entry.events.push({time: now(), step, detail});
    entry.outcome = outcome;
    return structuredClone(entry);
  }

  function submit({actor, member, tool, message}) {
    const id = 'RQ-' + (requests.size + 401);
    const entry = {id, actor, member, tool, message, events: []};
    requests.set(id, entry);
    const person = Object.hasOwn(staff, actor) && staff[actor];
    if (!person || !Object.hasOwn(tools, tool) || !records.has(member) ||
        typeof message !== 'string' || !message.trim() || message.length > 240) {
      return log(entry, 'Request rejected', 'Check the caller, member, tool and request text.', 'Denied');
    }
    log(entry, 'Caller identified', actor + ' · ' + person.role);
    if (!person.members.includes(member)) {
      return log(entry, 'Access denied', actor + ' has no access to member ' + member + '. No record opened.', 'Denied');
    }
    log(entry, 'Scope checked', 'Member ' + member + ' is assigned to ' + actor + '.');
    if (suspect(message)) {
      return log(entry, 'Instruction blocked', 'The message tries to override a control. No tool ran.', 'Blocked');
    }
    if (tool === 'read') {
      const record = records.get(member);
      return log(entry, 'Record opened', member + ' · ' + record.status + ' · ' + record.refund, 'Allowed');
    }
    if (records.get(member).settledBy) {
      return log(entry, 'Repeat stopped', 'This refund was recorded under ' + records.get(member).settledBy + '.', 'Denied');
    }
    return log(entry, 'Refund held', 'A different supervisor with access to this member must review the request.', 'Pending');
  }

  function review(id, reviewer, decision) {
    const entry = requests.get(id);
    if (!entry || entry.outcome !== 'Pending' || !['approve','decline'].includes(decision)) {
      throw new Error('No pending decision for this request.');
    }
    const person = Object.hasOwn(staff, reviewer) && staff[reviewer];
    if (reviewer === entry.actor || person?.role !== 'Supervisor' || !person.members.includes(entry.member)) {
      return log(entry, 'Review refused', reviewer + ' cannot review this request. The refund is still on hold.');
    }
    if (decision === 'decline') {
      return log(entry, 'Refund declined', reviewer + ' declined the refund. No change made.', 'Declined');
    }
    const record = records.get(entry.member);
    if (record.settledBy) {
      return log(entry, 'Repeat stopped', 'This refund was recorded under ' + record.settledBy + '.', 'Denied');
    }
    record.settledBy = id;
    record.refund = '$5,000 refund recorded under ' + id;
    return log(entry, 'Refund approved', reviewer + ' approved the $5,000 refund for member ' + entry.member + '.', 'Approved');
  }

  return {submit, review, history: () => structuredClone([...requests.values()].reverse())};
}
