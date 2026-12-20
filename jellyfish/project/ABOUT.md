# Did we count that order twice?

Compare the two event IDs on order 1048, then fix the mismatch and recheck the totals.

## Server-side tagging health monitor

1. Choose the Melbourne time window. The four totals count passing orders at each stage. Pixel and Conversion API delivery is only expected for orders with advertising consent. The order filter narrows the list without changing the totals for that window.
2. Select an order to see the GTM web record and its server-side receipt, GA4 sends, advertising event IDs and BigQuery row count. Compare the browser Pixel ID with the outgoing Conversion API ID. A mismatch can cause double counting. Reuse across orders can hide a sale.
3. Use the suggested repair or edit the API event ID and select Recheck. Try P-1048 for order 1048, then P-1052 to see a collision across two orders. Undo restores that order’s original record. Reset all restores every order and filter.
4. Filter the incident log by service or open status. Select an order number to review the failure, then replay the missing request or correct the warehouse load. The log retains resolved incidents.
5. Export CSV saves all orders in the chosen time window with current findings. Changes stay in this tab and disappear on reload. No events are sent externally.

## Scope

These local records cover purchases in one property on 18 December 2026, in Australian dollars. Order ID is the GA4 transaction_id. Each source row represents one GTM web purchase. A browser Pixel uses that same purchase event ID when allowed. The web and server containers should share an ID. The server sends GA4 purchase requests, forwards eligible advertising events and writes a separate BigQuery audit row. Analytics is enabled for all ten orders. Advertising consent varies.

The checks compare accepted GTM IDs, raw GA4 request counts and cents, paired advertising IDs, and warehouse cardinality. A repeated GA4 request is a tracking fault even if reporting later deduplicates it. Counts describe outbound requests and local receipts, without predicting platform attribution. A Cloud Run failure accounts for downstream gaps until replay. Correcting an order changes this local reconstruction only.

[Orders](repo/orders.csv) and [deliveries](repo/deliveries.csv) have no customer data. [Python](repo/health.py) runs the [SQL](repo/reconcile.sql) in SQLite, grouping deliveries before joining by order so retries cannot inflate unrelated counts. The extract assumes one server attempt and at most one API send per order. It allows repeated GA4 sends and warehouse rows. [The browser](repo/monitor.mjs) reruns checks on the current records including ID collisions across time windows.

## Rebuild and test

Serve this directory over HTTP. In repo, run the following commands.

```sh
python3 -B health.py
python3 -B -m unittest -v
node --test
```

For a scheduled GA4 check, run `python3 -B health.py --check`. Exit code 1 flags the three original exceptions, and 0 means every source order has one matching send.
