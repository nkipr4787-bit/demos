-- Expand the imported snapshot into invoice facts, keeping repeated rows.
-- Each run covers a single business date. Source location survives the migration.
CREATE TEMP VIEW fact_sales AS
WITH copies(n) AS (SELECT 1 UNION ALL SELECT 2)
SELECT run, location, invoice, cents, loaded_key
FROM pos JOIN copies ON copies.n <= pos.loaded_copies;

-- Keep missing invoices in the comparison. Never join the two sides on the
-- migrated key itself, since a wrong key would hide an affected location.
CREATE TEMP VIEW reconciliation AS
WITH totals AS (
    SELECT run, location, invoice, COUNT(*) AS copies, SUM(cents) AS loadedCents,
           MIN(loaded_key) AS loadedKey
    FROM fact_sales GROUP BY run, location, invoice
)
SELECT p.run, p.location, p.invoice, p.cents,
       COALESCE(t.copies, 0) AS copies, COALESCE(t.loadedCents, 0) AS loadedCents,
       t.loadedKey
FROM pos p LEFT JOIN totals t USING (run, location, invoice);
