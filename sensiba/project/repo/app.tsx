import { useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createHandovers, issues, openCount, review, reviewers, status,
  type Engagement, type Issue, type Item, type Reviewer
} from './review.ts';

const time = new Intl.DateTimeFormat('en-AU', {
  hour: 'numeric', minute: '2-digit', second: '2-digit'
});

function Indicator({open}: {open: boolean}) {
  return <svg className="indicator" aria-hidden="true" viewBox="0 0 24 24" width="23" height="23">
    <circle cx="12" cy="12" r="11" fill={open ? 'var(--coral)' : 'var(--bright)'} />
    <path d={open ? 'M12 6.5v6.6 M12 17.1v.1' : 'M6.8 12.5l3.4 3.3 7-7.4'}
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>;
}

function Handovers({records, active, choose}: {
  records: Engagement[]; active: Engagement; choose: (id: string) => void;
}) {
  return <section className="queue">
    <h2><label htmlFor="handover">Handovers</label></h2>
    <select id="handover" value={active.id} onChange={e => choose(e.target.value)}>
      {records.map(r => <option key={r.id} value={r.id}>{r.service} · {status(r)}</option>)}
    </select>
    <div className="records">
      {records.map(r =>
        <button key={r.id} type="button" aria-current={active.id === r.id}
          onClick={() => choose(r.id)}>
          <strong>{r.service}</strong>
          <span>{r.id} · {status(r)}</span>
        </button>
      )}
    </div>
  </section>;
}

function IssueForm({item, save, cancel}: {
  item: Item; save: (note: string, issue: Issue) => void; cancel: () => void;
}) {
  const [issue, setIssue] = useState<Issue>(issues[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!note.trim()) {
      setError(item.issue ? 'Describe how you resolved the issue.' : 'Describe the issue.');
      input.current?.focus();
      return;
    }
    save(note, issue);
  }

  return <form onSubmit={submit} onKeyDown={e => { if (e.key === 'Escape') cancel(); }}>
    {!item.issue && <label>Issue
      <select value={issue} onChange={e => setIssue(e.target.value as Issue)}>
        {issues.map(value => <option key={value}>{value}</option>)}
      </select>
    </label>}
    <label>{item.issue ? 'How did you resolve it?' : 'What needs checking?'}
      <textarea ref={input} autoFocus rows={2} maxLength={240} value={note}
        aria-invalid={!!error} aria-describedby={error ? 'error' : undefined}
        onChange={e => {setNote(e.target.value); setError('');}} />
    </label>
    {error && <p id="error" role="alert">{error}</p>}
    <div className="row">
      <button className="primary" type="submit">{item.issue ? 'Save resolution' : 'Save flag'}</button>
      <button className="text" type="button" onClick={cancel}>Cancel</button>
    </div>
  </form>;
}

function AuditTrail({record}: {record: Engagement}) {
  return <section className="audit">
    <h2>Audit trail · {record.id}</h2>
    <ol>
      {record.history.slice().reverse().map((entry, i) =>
        <li key={record.history.length - i}>
          <time dateTime={new Date(entry.at).toISOString()}>{time.format(entry.at)}</time>
          <strong>{entry.by}</strong>
          <div>{entry.action}{entry.note && <p>{entry.note}</p>}</div>
        </li>
      )}
    </ol>
  </section>;
}

function Review({record, update, next}: {
  record: Engagement; update: (r: Engagement) => void; next?: () => void;
}) {
  const [by, setBy] = useState<Reviewer>(reviewers[0]);
  const [editing, setEditing] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const count = openCount(record);
  const blocked = count > 0 || editing !== null;

  function finish(index: number) {
    setEditing(null);
    buttons.current[index]?.focus({preventScroll: true});
  }

  function save(index: number, item: Item, note: string, issue: Issue) {
    const result = review(record, by, item.issue
      ? {type: 'resolve', index, note}
      : {type: 'flag', index, issue, note});
    update(result);
    setMessage(`${item.name} ${item.issue ? 'resolved' : 'flagged'}. ${status(result)}.`);
    finish(index);
  }

  return <div className="review">
    <section aria-labelledby="subject">
      <div className="subject">
        <h2 id="subject">{record.title}</h2>
        {!record.signedBy && <select aria-label="Review as" value={by}
          onChange={e => {setBy(e.target.value as Reviewer); setConfirmed(false);}}>
          {reviewers.map(r => <option key={r}>{r}</option>)}
        </select>}
      </div>
      <ul>
        {record.items.map((item, index) => {
          const label = item.issue ? 'Resolve' : 'Flag issue';
          return <li className="document" key={item.name}>
            <Indicator open={!!item.issue} />
            <div>
              <h3>{item.name}</h3>
              <p>{item.issue || 'Checked'}{item.note && ' · ' + item.note}</p>
            </div>
            {!record.signedBy && <button className="text edit" type="button"
              ref={node => {buttons.current[index] = node;}}
              aria-expanded={editing === index} aria-label={label + ' for ' + item.name}
              onClick={() => {setEditing(editing === index ? null : index); setConfirmed(false);}}>
              {label}
            </button>}
            {editing === index && <IssueForm item={item} cancel={() => finish(index)}
              save={(note, issue) => save(index, item, note, issue)} />}
          </li>;
        })}
      </ul>
    </section>
    <div className="sign">
      {record.signedBy ? <>
        <strong>{record.id} signed off by {record.signedBy}</strong>
        {next && <button type="button" className="text" onClick={next}>Next handover</button>}
      </> : <>
        {blocked
          ? <p id="reason">{editing !== null ? 'Save or cancel your changes before sign-off.'
            : count === 1 ? 'Resolve the last item before sign-off.' : `Resolve all ${count} items before sign-off.`}</p>
          : <label className="confirm"><input type="checkbox" checked={confirmed}
              onChange={e => setConfirmed(e.target.checked)} />I’ve reviewed the evidence for {record.id}.</label>}
        <button type="button" className="primary" disabled={blocked || !confirmed}
          aria-describedby={blocked ? 'reason' : undefined}
          onClick={() => {
            update(review(record, by, {type: 'sign', confirmed}));
            setMessage(`${record.id} signed off by ${by}.`);
          }}>Sign off</button>
      </>}
    </div>
    <div className="sr-only" role="status">{message}</div>
    <AuditTrail record={record} />
  </div>;
}

function App() {
  const [records, setRecords] = useState(() => createHandovers());
  const [id, setId] = useState(records[0]!.id);
  const [resetting, setResetting] = useState(false);
  const active = records.find(r => r.id === id)!;
  const next = records.find(r => r.id !== id && !r.signedBy);

  function choose(id: string) {
    setId(id);
    setResetting(false);
  }

  return <>
    <header>
      <h1>Workspace</h1>
      {resetting ? <div className="row">
        <span>Clear all changes?</span>
        <button type="button" className="text" onClick={() => {
          const fresh = createHandovers();
          setRecords(fresh);
          choose(fresh[0]!.id);
        }}>Reset all</button>
        <button type="button" className="text" onClick={() => setResetting(false)}>Cancel</button>
      </div> : <button type="button" className="text" onClick={() => setResetting(true)}>Reset handovers</button>}
    </header>
    <div className="workspace">
      <Handovers records={records} active={active} choose={choose} />
      <Review key={id + '-' + active.history[0]!.at} record={active}
        update={result => setRecords(records.map(r => r.id === id ? result : r))}
        next={next && (() => choose(next.id))} />
    </div>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
