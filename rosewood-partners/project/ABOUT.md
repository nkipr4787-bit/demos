# Can the sales report go out?

Find the two errors behind matching sales totals, then reload the affected stores.

## Review a trading day

1. Select a run. Store POS and Venue POS belong to the sister brand. Group POS is a clean comparison. Each run covers 18 December 2026. Times are local to Melbourne.
2. Select a location in the comparison table. Both bars use the same scale across the run. The gap is the loaded value less the POS value. Check the invoice numbers, row counts and location keys below.
3. Reload a location to replace its loaded rows with one entry per source invoice and the expected group key. Undo the reload to recover the original rows. The list of issues, alerts and refresh decisions updates immediately.
4. Switch individual star schema checks off and on. A skipped check holds every measure that depends on it. Open each Power BI measure to read its DAX and any blockers. The displayed figures come from the current load, even when held.
5. Export the summary as CSV for all runs. Each row has the location figures and findings alongside run-level checks, measure readiness and a short analyst update. Reset all restores the original records and switches.

## Data flow

The input contains invented, neutral transactions. [Python](repo/pipeline.py) loads the [POS extract](repo/pos.csv) and a location dimension into in-memory SQLite. Each record carries its source cents, number of landed rows and loaded location key. The [SQL](repo/reconcile.sql) expands those copies and left joins their totals to the source by run, original location and invoice. This preserves absent rows and makes key mismatches visible. The output is [runs.json](runs.json).

[Browser calculations](repo/monitor.mjs) use integer cents. The model expects one fact per source invoice and one group key per location. The source roster covers locations with at least one invoice. It cannot identify a location missing from both extracts. Repeated rows in this extract carry the same key and amount. A real migration would also reconcile against opening calendars and check for target-only records.

Sales and invoice counts require coverage and invoice integrity. Distinct trading locations require coverage and valid keys. A location mapping error holds the dimensional breakdown even if overall sales are accurate. All measures must pass before refreshing the report. The browser calculates the equivalents of the displayed DAX locally. No live warehouse, connector or reporting service is called. Changes remain local to the tab until a reset or reload.

## Build and test

Serve the site over HTTP. In this directory, rebuild the run file with Python and run both test suites with Python and Node.js.

```sh
cd repo
python3 -B pipeline.py
python3 -B -m unittest -v
node --test
```
