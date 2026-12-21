// Shared by the in-page Fetch handler and the HTTP integration tests.
export const outcomes = { within: 'Within policy', outside: 'Outside policy' };

export function conditions({ days, completed, total, certificate }) {
  return [
    { name: 'Purchase window', pass: days <= 30, text: days === 1 ? '1 day' : days + ' days' },
    // Compare the fraction itself. Rounding the percentage could hide a breach.
    { name: 'Lesson limit', pass: completed * 5 <= total * 4, text: completed + ' of ' + total },
    { name: 'Certificate', pass: !certificate, text: certificate ? 'Issued' : 'None issued' }
  ];
}

function valid(body) {
  return body && Object.keys(body).length === 4 &&
    Number.isSafeInteger(body.order_id) && body.order_id > 0 &&
    Number.isInteger(body.days) && body.days >= 0 && body.days <= 36500 &&
    Number.isInteger(body.completed) && body.completed >= 0 &&
    typeof body.certificate === 'boolean';
}

const json = (data, status = 200) => Response.json(data, { status });
const error = (message, status) => json({ error: message }, status);

export function createApi(SQL, schema) {
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON');
  db.run(schema);

  function rows(sql, params = []) {
    const query = db.prepare(sql);
    try {
      query.bind(params);
      const result = [];
      while (query.step()) {
        const row = query.getAsObject();
        result.push({ ...row, certificate: Boolean(row.certificate) });
      }
      return result;
    } finally {
      query.free();
    }
  }

  async function handle(request) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname === '/api/purchases' && request.method === 'GET') {
      return json(rows('SELECT * FROM purchases ORDER BY order_id'));
    }
    if (pathname !== '/api/refund-checks') return error('Unknown route.', 404);
    if (request.method === 'GET') {
      const filter = searchParams.get('outcome');
      if (filter === null) return json(rows('SELECT * FROM checks ORDER BY id DESC'));
      if (!Object.hasOwn(outcomes, filter)) return error('Unknown outcome.', 400);
      return json(rows('SELECT * FROM checks WHERE outcome = ? ORDER BY id DESC', [filter]));
    }
    if (request.method !== 'POST') return error('Use GET or POST.', 405);
    if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
      return error('Send a JSON request.', 415);
    }
    let body;
    try { body = await request.json(); }
    catch { return error('The request must contain valid JSON.', 400); }
    if (!valid(body)) return error('Check the order, days, lessons and certificate status.', 422);

    const { order_id, days, completed, certificate } = body;
    const [purchase] = rows('SELECT * FROM purchases WHERE order_id = ?', [order_id]);
    if (!purchase) return error('Purchase not found.', 404);
    const { total } = purchase;
    if (completed > total) return error('This course has ' + total + ' lessons.', 422);

    const within = conditions({ ...body, total }).every(test => test.pass);
    const [saved] = rows(
      `INSERT INTO checks (order_id, days, completed, total, certificate, outcome)
       VALUES (?, ?, ?, ?, ?, ?) RETURNING *`,
      [order_id, days, completed, total, Number(certificate), within ? 'within' : 'outside']
    );
    return json(saved, 201);
  }

  return { handle, close: () => db.close() };
}

export function requestFor(path, data) {
  // This origin only identifies the route. No network call is made by the page.
  return new Request(new URL('/api/' + path, 'http://localhost'), data === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
}

export function fields({ order_id, days, completed, certificate }) {
  return { order_id, days, completed, certificate };
}

export function csv(rows) {
  const keys = ['id', 'order_id', 'days', 'completed', 'total', 'certificate', 'outcome', 'checked_at'];
  return [keys.join(','), ...rows.map(row => keys.map(key => row[key]).join(','))].join('\r\n') + '\r\n';
}
