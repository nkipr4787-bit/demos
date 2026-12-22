# Payment event flow

I built this tool to check whether a customer could pay twice when a banking app loses the response to a payment. Each request has a trace through API validation, an event queue and a ledger.

## Try it

1. Submit the $48 payment with **Timeout after ledger write**. The app misses the response, but the ledger already has one entry.
2. Select **Retry payment**. The API recognises the payment ID and returns the existing charge. Select **Replay event** to send the event directly to the worker. The total stays at $48 and the duplicate count reaches two.
3. Change the amount to $49 without changing the ID. Submit again. The API returns 409 and the original amount stays in place.
4. Select **New ID**, choose **Timeout before ledger write** and submit. One event waits in the queue. Select **Retry delivery** to post it once. The total is now $97.
5. Use **Normal delivery** with another new ID for an uninterrupted payment. Select any payment in the table to inspect its latest trace.
6. Select **Run checks** to run five tests on independent ledgers. The three release checks need manual verification in the deployment environment. **Reset all** clears both checklists and the payment history.

## How it works

The [payment code](repo/payments.mjs) parses Australian dollars into integer cents. It accepts positive amounts up to $9,999.99 with up to two decimal places. Payment IDs contain up to twelve letters, digits or hyphens and start with a letter or digit. Matching ignores letter case and surrounding spaces.

Each new ID reserves one amount and creates one event. The API rejects invalid inputs with 422 and conflicting amounts with 409. A matching request can finish a pending event or return a completed payment. The worker independently checks the payment ID before writing. The total comes from the ledger, so retries and event deliveries cannot add to it without a new entry.

The browser runs the steps in memory in a single tab. Reloading clears the records. The flow uses no bank accounts or external services. The checks cover local processing only. A deployed service would also need to test concurrent workers, durable storage and recovery across process restarts.

## Verify

Serve this directory over HTTP and open [the payment flow](index.html). From this directory, run `node --test repo/payments.test.mjs` with Node.js 24. The [tests](repo/payments.test.mjs) use the same module as the page and require no packages.
