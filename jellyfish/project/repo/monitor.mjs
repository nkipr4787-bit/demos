// All records represent purchase events within a single web property.
// A pair of Pixel and API sends is expected when advertising is allowed.
export function checkOrders(orders) {
  const owners = new Map();
  for (const r of orders) {
    for (const id of [r.ads && r.web, r.api].filter(Boolean)) {
      if (!owners.has(id)) owners.set(id, new Set());
      owners.get(id).add(r.id);
    }
  }
  return orders.map(r => {
    const other = [r.api, r.ads && r.web].flatMap(id => [...(owners.get(id) || [])])
      .find(id => id !== r.id);
    const gtm = !!r.server && r.web === r.server;
    const ga4 = r.ga4 === 1 && r.ga4_cents === r.cents;
    const api = r.ads ? r.api === r.web && !other : r.api ? false : null;
    const bq = r.bq === 1;
    const failed = !(r.http >= 200 && r.http < 300);
    let finding = 'Matched';
    if (failed) finding = 'Cloud Run failed';
    else if (!gtm) finding = 'GTM ID mismatch';
    else if (!ga4) finding = r.ga4 > 1 ? 'GA4 duplicate' : !r.ga4 ? 'GA4 missing' : 'GA4 value gap';
    else if (api === false) finding = !r.ads ? 'Consent conflict' : other ? 'ID reused' :
      !r.api ? 'API missing' : 'Split event ID';
    else if (!bq) finding = r.bq ? 'BigQuery duplicate' : 'BigQuery missing';
    return {...r, checks:{gtm, ga4, api, bq}, failed, other, finding, ok:finding === 'Matched'};
  });
}

export function metrics(orders) {
  return ['gtm','ga4','api','bq'].map(key => {
    const applicable = orders.filter(r => r.checks[key] !== null);
    return [applicable.filter(r => r.checks[key]).length, applicable.length];
  });
}

export function matches(row, filter) {
  if (filter === 'all') return true;
  if (filter === 'open') return !row.ok;
  if (filter === 'ok') return row.ok;
  if (filter === 'consent') return !row.ads;
  return row.checks[filter] === false;
}

export function repair(row) {
  // Rebuild only missing downstream deliveries after a failed service request.
  const r = {...row};
  if (!(r.http >= 200 && r.http < 300)) {
    r.http = 200;
    if (!r.ga4) Object.assign(r, {ga4:1, ga4_cents:r.cents});
    if (r.ads && !r.api) r.api = r.web;
    if (!r.bq) r.bq = 1;
  }
  if (r.server !== r.web) r.server = r.web;
  else if (r.ga4 !== 1 || r.ga4_cents !== r.cents) Object.assign(r, {ga4:1, ga4_cents:r.cents});
  else if (!r.ads && r.api || r.ads && r.api !== r.web) r.api = r.ads ? r.web : null;
  else if (r.bq !== 1) r.bq = 1;
  return r;
}

export function changeApi(row, input) {
  const id = input.trim();
  if (!row.ads || !row.server) throw Error('This order has no eligible API delivery.');
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$/.test(id)) throw Error('Use 1 to 24 letters, numbers, hyphens or underscores. Start with a letter or number.');
  return {...row, api:id};
}

export function incidents(originals, current) {
  return originals.flatMap(r => {
    const now = current.find(order => order.id === r.id);
    if (!now) return [];
    if (!(r.http >= 200 && r.http < 300)) {
      return [{...r, service:'Cloud Run', detail:'HTTP ' + (r.http || 'timeout') + ' · GTM request failed',
        open:now.failed, result:'Request replayed'}];
    }
    if (r.bq !== 1) {
      return [{...r, service:'BigQuery', detail:r.bq ? 'Repeated order in load' : 'Order absent from load',
        open:!now.checks.bq, result:r.bq ? 'Duplicate removed' : 'Row backfilled'}];
    }
    return [];
  });
}

export function csv(orders) {
  const rows = [['Order','Time AEDT','Web ID','Server ID','Order AUD','GA4 sends','GA4 raw AUD',
    'Ads consent','Pixel ID','API ID','Cloud Run HTTP','BigQuery rows','Finding','Conflicts with']];
  for (const r of orders) rows.push([r.id,r.time,r.web,r.server,(r.cents/100).toFixed(2),r.ga4,
    (r.ga4_cents/100).toFixed(2),r.ads ? 'Granted' : 'Withheld',r.ads ? r.web : '',r.api,r.http,
    r.bq,r.finding,r.other]);
  return rows.map(row => row.map(v => '"' + String(v ?? '').replaceAll('"','""') + '"').join(',')).join('\r\n') + '\r\n';
}
