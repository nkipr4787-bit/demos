# Invoice Relay

A warehouse submits a supplier invoice. The ledger saves the bill and the response goes missing. What should happen when someone presses retry and a second supplier uses the same invoice number?

## Run locally

Use Node.js 20 or newer. There are no dependencies, credentials or network requests.

```sh
node demo.js INV-0847
node demo.js PK-409
node --test
```

Run `node demo.js` for all 16 fictional transfers, or pass part of a supplier name. Each case starts with two independent empty stores. The browser prototype uses the same functions as `index.js`.

## Read the trace

For Harbour Produce both strategies create B7001, then reuse it on retry. North Mill Foods also uses INV-0847. The proposed invoice-only index blocks this delivery. The revised key includes organisation, supplier and invoice, so North Mill receives B7002. For PK-409 the amount changes on retry and the test stops approval even though the next delivery is valid.

`createLedger` returns a function for posting one bill. It trims and uppercases identifiers, preserves leading zeroes and compares positive amounts in integer cents. Each warehouse represents a separate organisation in these fixtures. Missing identifiers, zero and more than two decimal places are rejected. `replay` passes the same three events through each strategy. A pass requires exactly two bills, with a stable reference for the retry.

## Deployment boundary

The store is synchronous, local and in memory. It models a lost acknowledgement after a successful write. A real integration would need stable organisation and supplier IDs, durable uniqueness, concurrent worker tests and reconciliation of unknown remote outcomes. Verify the target API’s retry contract before connecting a ledger. This prototype makes no calls to Xero.

Concept by Nathaniel Gaitho · Sample data only.
