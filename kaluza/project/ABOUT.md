# Meter-to-Bill Idempotency & Replay Inspector

I built this inspector to check that delivering a meter reading twice leaves the bill unchanged and to show how an engineer on call could investigate conflicting readings.

## Try it

1. Open trace T103 on meter 731. Select **Replay reading**. The duplicate count increases and the usage charge stays at $0.36. **Original T101** shows the first charge.
2. Choose **View alert**. Compare T102’s 1.8 kWh with the original 1.2 kWh. Select **Acknowledge alert** and then **Keep original and resolve**. A replay of that conflict keeps the same resolution.
3. Send 0.15 kWh for 08:30. The extra 4.5 cents rounds to 5 cents. Send it again and check that the total stays at $0.41.
4. Switch to meter 842 to inspect a separate bill for the same day. **Reset all** restores both meters.

## Calculation

The [TypeScript ledger](repo/ledger.ts) uses the meter and half-hour ending timestamp, including the Melbourne offset, as the billing key. The first reading wins. The delivery ID changes on each retry. An identical value adds no charge. A different value creates an alert grouped by billing key and incoming watt-hours.

Usage is stored as whole watt-hours and charges as whole Australian cents. Each interval rounds half up at a fixed 30¢ per kWh. Only usage charges are included. The tariff, meters, readings and traces are local working records. They remain in memory for the current tab. There are no external billing, database or monitoring connections.

## Verify

Serve the site over HTTP and open this directory. The browser and tests import the same [compiled module](repo/ledger.js). From this directory, use TypeScript 5.9.3 to rebuild with `tsc -p repo`. Run `node --test repo/ledger.test.mjs` with Node.js 24 to check retries, independent intervals and meters, conflict resolution, input validation and rounding.
