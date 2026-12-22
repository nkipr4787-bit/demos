import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { categories, states, empty, initial, estimate, explainZero, publish, readShoppers, validate } from './audience.ts'
import type { Estimate, Rules, Shopper, Totals } from './audience.ts'

const dollars = (cents: number | null) => cents === null ? '–' : '$' + (cents / 100).toFixed(2)
const percent = (rate: number | null) => rate === null ? '–' : rate.toFixed(1) + '%'

function Metrics({ totals }: { totals: Totals }) {
  return <div id="metrics" aria-live="polite" aria-atomic="true">
    <div>Estimated reach<strong>{totals.reach}</strong></div>
    <div>Control group<strong>{totals.control}</strong></div>
    <div>Prior purchase rate<strong>{percent(totals.priorRate)}</strong></div>
    <div>Prior average spend<strong>{dollars(totals.averageCents)}</strong></div>
  </div>
}

type Choice = string | number
function Select<T extends Choice>({ label, options, value, change, format = String }: {
  label: string, options: readonly T[], value: T, change: (value: T) => void, format?: (value: T) => string
}) {
  return <label>{label}
    <select value={value} onChange={e => change(options[e.target.selectedIndex]!)}>
      {options.map(option => <option key={option} value={option}>{format(option)}</option>)}
    </select>
  </label>
}

function RulesForm({ rules, update }: { rules: Rules, update: (patch: Partial<Rules>) => void }) {
  return <section aria-labelledby="rules">
    <h2 id="rules">Audience rules</h2>
    <div className="fields">
      <label className="wide">Segment name
        <input maxLength={44} value={rules.name} onChange={e => update({ name: e.target.value })} />
      </label>
      <Select label="Category" options={categories} value={rules.category}
        change={category => update({ category })} />
      <Select label="State or territory" options={['All', ...states] as const} value={rules.state}
        change={state => update({ state })} />
      <Select label="Purchase period" options={[7, 14, 30, 60]} value={rules.days}
        format={n => 'Last ' + n + ' days'} change={days => update({ days })} />
      <Select label="Minimum purchases" options={[1, 2, 3, 4, 5]} value={rules.minimum}
        change={minimum => update({ minimum })} />
      <Select label="Control group" options={[0, 5, 10, 15, 20, 25]} value={rules.control}
        format={n => n + '%'} change={control => update({ control })} />
      <p className="hint">Set these shoppers aside to compare purchases after the campaign.</p>
    </div>
  </section>
}

function Breakdown({ preview }: { preview: Estimate }) {
  const { totals: t, rules } = preview
  const rows: [string, number][] = [
    [rules.state === 'All' ? 'All locations' : 'In ' + rules.state, t.local],
    ['Bought ' + rules.category.toLowerCase(), t.buyers],
    ['Met the minimum', t.matched],
    ['Opted in', t.eligible],
    ['After control group', t.reach]
  ]
  const reason = explainZero(t)
  return <>
    <h2 id="reach">Reach breakdown</h2>
    <dl>{rows.map(([label, count]) =>
      <div key={label}>
        <dt>{label}</dt>
        <dd><span className="track" aria-hidden="true"><span style={{width: 100 * count / t.total + '%'}} /></span>{count}</dd>
      </div>
    )}</dl>
    <p className={reason ? 'issue' : 'note'} role="status">{reason ||
      (t.matched - t.eligible) + ' excluded without opt-in. ' + t.control + ' in the control group.'}</p>
  </>
}

function Saved({ segments }: { segments: Estimate[] }) {
  if (!segments.length) return null
  return <section id="published" aria-labelledby="saved">
    <h2 id="saved">Published segments</h2>
    {segments.map(({ rules, totals }, i) => {
      const id = 'SEG-' + String(segments.length - i).padStart(3, '0')
      const json = JSON.stringify({ id, rules, totals }, null, 2)
      return <div className="record" key={id}>
        <div>
          <h3>{rules.name}</h3>
          <p>{rules.category} · {rules.state === 'All' ? 'All locations' : rules.state} · {rules.minimum}+ purchases in {rules.days} days</p>
          <p>Estimated reach {totals.reach} · Control group {totals.control} · Prior purchase rate {percent(totals.priorRate)}</p>
        </div>
        <a href={'data:application/json;charset=utf-8,' + encodeURIComponent(json)} download={id + '.json'}>Download {id}</a>
      </div>
    })}
  </section>
}

function Builder({ records }: { records: Shopper[] }) {
  const [rules, setRules] = useState(initial)
  const [checked, setChecked] = useState<Estimate | null>(null)
  const [segments, setSegments] = useState<Estimate[]>([])
  const [notice, setNotice] = useState('')
  const preview = estimate(records, rules)
  const names = segments.map(s => s.rules.name)
  const checks = checked && validate(checked.rules, checked.totals, names)
  const ready = checks?.every(c => !c.issue)
  const update = (patch: Partial<Rules>) => {
    const next = { ...rules, ...patch }
    if (!('name' in patch) && rules.name === rules.category + ' buyers')
      next.name = next.category + ' buyers'
    setRules(next)
    setChecked(null)
    setNotice('')
  }
  function save() {
    try {
      const snapshot = publish(rules, records, checked, names)
      setSegments([snapshot, ...segments])
      setNotice('Published “' + snapshot.rules.name + '” in this tab.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Run checks again.')
    }
    setChecked(null)
  }

  return <>
    <header>
      <h1>Audience builder</h1>
      <div className="actions">
        <button className="link" onClick={() => update(empty)}>Try zero matches</button>
        <button onClick={() => update(initial)}>Reset rules</button>
      </div>
    </header>
    <Metrics totals={preview.totals} />
    <p className="note">Prior figures cover both groups in the 30 days before the purchase period.</p>
    <div className="split">
      <RulesForm rules={rules} update={update} />
      <section id="review" aria-labelledby="reach">
        <Breakdown preview={preview} />
        <h3>Publish checks</h3>
        <div role="status">
          {checks ? <ul>{checks.map(c => <li key={c.label}>{c.label}
            <strong className={c.issue ? 'issue' : 'pass'}>{c.issue || 'Passed'}</strong>
          </li>)}</ul> : <p>{notice || 'Use a unique name. Reach at least 20 shoppers and set aside 5 or more for comparison.'}</p>}
        </div>
        <div className="actions">
          <button className={ready ? '' : 'primary'} onClick={() => { setChecked(preview); setNotice('') }}>Run checks</button>
          <button className="primary" disabled={!ready} onClick={save}>Publish segment</button>
        </div>
      </section>
    </div>
    <Saved segments={segments} />
    <details>
      <summary>How the estimates work</summary>
      <p>Each shopper counts once. Only purchases in the selected category and period count towards the minimum. Shoppers who haven’t opted in are excluded.</p>
      <p>The control group is the chosen percentage of eligible shoppers, rounded to the nearest person. Estimated reach is everyone left after setting that group aside.</p>
      <p>The prior purchase rate is the share of eligible shoppers who bought the category in the preceding 30 days. Average spend includes every eligible shopper, even those who spent $0 on the category. A dash means there’s nobody to measure.</p>
      <p>Publish saves the segment in this tab until you reload. Downloads include rules and totals only. Reset rules keeps published segments.</p>
    </details>
  </>
}

function App() {
  const [records, setRecords] = useState<Shopper[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10000)
    let current = true
    async function load() {
      try {
        const response = await fetch('shoppers.json', { signal: controller.signal })
        if (!response.ok) throw new Error()
        const rows = readShoppers(await response.json())
        if (current) setRecords(rows)
      } catch {
        if (current) setFailed(true)
      } finally {
        clearTimeout(timer)
      }
    }
    load()
    return () => { current = false; clearTimeout(timer); controller.abort() }
  }, [attempt])
  if (records) return <Builder records={records} />
  return <>
    <header><h1>Audience builder</h1></header>
    {failed ? <div className="actions">
      <p role="alert">Couldn’t load the shopper records. Reach is unavailable.</p>
      <button className="primary" onClick={() => { setFailed(false); setAttempt(attempt + 1) }}>Retry</button>
    </div> : <p role="status">Loading shopper records…</p>}
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
