# Carrier & Store Dispatch Event Tracer

I built this tool to find the scan that left a retailer’s dispatch screen behind the carrier.

## Trace a pickup

1. Select order 4821. The carrier recorded pickup at 09:14, but the store returned HTTP 503. Select either event to inspect its payload.
2. Choose **Replay webhook** on the pickup. Check the new store status and response history. Replay it again to verify that a duplicate leaves the order unchanged.
3. Filter to **Mismatch** and choose 4823. Replaying the transit event first returns HTTP 409 because pickup is missing. **Reconcile order** applies both updates in sequence.
4. Use **Run feed** for a new scan every four seconds or **Next scan** for one update. Carrier and status filters narrow the list. The totals always cover all orders. **Reset all** restores the initial shift.

The feed uses local records for three retailers and three carriers. All times are Melbourne time. Each payload has a unique ID derived from its order and sequence. The store accepts the next sequence only and acknowledges earlier deliveries without advancing twice. The log and all changes live in the current tab. The tool makes no calls to carrier or store systems.

## Verify

Serve the site over HTTP and open this folder. From this directory run `node --test repo/dispatch.test.mjs` to check filtering, duplicate handling, sequence gaps and the whole shift. The browser and tests share [dispatch.mjs](repo/dispatch.mjs).
