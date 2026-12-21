CREATE TABLE purchases (
  order_id INTEGER PRIMARY KEY,
  total INTEGER NOT NULL CHECK (total > 0),
  days INTEGER NOT NULL CHECK (days >= 0),
  completed INTEGER NOT NULL CHECK (completed BETWEEN 0 AND total),
  certificate INTEGER NOT NULL CHECK (certificate IN (0, 1))
) STRICT;

INSERT INTO purchases (order_id, total, days, completed, certificate) VALUES
  (1042, 10, 30, 8, 0),
  (1043, 12, 31, 5, 0),
  (1044,  8, 16, 8, 1),
  (1045, 20,  7, 3, 0);

CREATE TABLE checks (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES purchases(order_id),
  days INTEGER NOT NULL CHECK (days BETWEEN 0 AND 36500),
  completed INTEGER NOT NULL CHECK (completed BETWEEN 0 AND total),
  total INTEGER NOT NULL CHECK (total > 0),
  certificate INTEGER NOT NULL CHECK (certificate IN (0, 1)),
  outcome TEXT NOT NULL CHECK (outcome IN ('within', 'outside')),
  checked_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;
