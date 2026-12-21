// Usage-only ledger for one Melbourne morning. Each interval ends at the displayed time.
export const date = '2026-12-22';
export const rate = 30; // cents per kWh
export const meters = ['731', '842'];
export const intervals = ['08:00','08:30','09:00','09:30','10:00','10:30'];

type Reading = { meter: string; end: string; wh: number };
type Delivery = Reading & {
  id: string; key: string; outcome: 'Billed' | 'Duplicate' | 'Conflict';
  source: string; original: string; before: number; after: number;
};
type Alert = { id: string; state: 'Open' | 'Acknowledged' | 'Resolved'; events: string[] };

export function wattHours(value: string): number {
  if (!/^\d{1,2}(\.\d{1,3})?$/.test(value)) throw new Error('Enter 0 to 99.999 kWh with up to three decimal places.');
  const [kwh, fraction = ''] = value.split('.');
  return Number(kwh) * 1000 + Number(fraction.padEnd(3, '0'));
}

export function cents(wh: number): number {
  return Math.floor((wh * rate + 500) / 1000);
}

export function createLedger() {
  const accepted = new Map<string, Delivery>();
  const log = new Map<string, Delivery>();
  const alerts = new Map<string, Alert>();

  function totals(meter: string) {
    const rows = [...accepted.values()].filter(r => r.meter === meter);
    return {
      wh: rows.reduce((sum, r) => sum + r.wh, 0),
      cost: rows.reduce((sum, r) => sum + cents(r.wh), 0),
      duplicates: [...log.values()].filter(r => r.meter === meter && r.outcome === 'Duplicate').length,
      active: [...alerts.values()].filter(a => a.state !== 'Resolved' && log.get(a.id)?.meter === meter).length
    };
  }

  function ingest({meter, end, wh}: Reading, source = '') {
    if (!meters.includes(meter) || !intervals.includes(end) || !Number.isInteger(wh) || wh < 0 || wh > 99999)
      throw new Error('Invalid meter, interval or usage.');
    const key = meter + '/' + date + 'T' + end + ':00+11:00';
    const prior = accepted.get(key);
    const id = 'T' + (log.size + 101);
    const before = totals(meter).cost;
    const delivery: Delivery = {
      id, key, meter, end, wh, source, before, original: prior?.id ?? id,
      outcome: !prior ? 'Billed' : prior.wh === wh ? 'Duplicate' : 'Conflict',
      after: before + (prior ? 0 : cents(wh))
    };
    if (!prior) accepted.set(key, delivery);
    if (delivery.outcome === 'Conflict') {
      // Identical retries share the same investigation, including its resolution.
      const fingerprint = key + '/' + wh;
      const alert = alerts.get(fingerprint) ?? {id, state:'Open', events:[]};
      alert.events.push(id + ' · Held for review');
      alerts.set(fingerprint, alert);
    }
    log.set(id, delivery);
    return delivery;
  }

  function inspect(id: string) {
    const item = log.get(id);
    if (!item) throw new Error('Unknown trace.');
    return structuredClone({
      item, original: accepted.get(item.key)!,
      alert: alerts.get(item.key + '/' + item.wh)
    });
  }

  function review(id: string) {
    const {item} = inspect(id);
    const alert = alerts.get(item.key + '/' + item.wh);
    if (!alert || alert.state === 'Resolved') throw new Error('No active alert.');
    if (alert.state === 'Open') {
      alert.state = 'Acknowledged';
      alert.events.push(id + ' · On call acknowledged the mismatch');
    } else {
      alert.state = 'Resolved';
      alert.events.push(id + ' · Kept the reading from ' + item.original);
    }
  }

  return {
    submit: (reading: Reading) => structuredClone(ingest(reading)),
    replay: (id: string) => structuredClone(ingest(inspect(id).item, id)),
    history: (meter: string) => structuredClone([...log.values()].filter(r => r.meter === meter).reverse()),
    openAlert: (meter: string) => [...alerts.values()].find(a => a.state !== 'Resolved' && log.get(a.id)?.meter === meter)?.id,
    inspect, review, totals
  };
}
