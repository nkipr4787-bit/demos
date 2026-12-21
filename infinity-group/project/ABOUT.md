# Broker document sync

A broker has received a bank statement. The internal app has the receipt, but Zoho CRM still lists the statement as requested. This tool reconciles the two statuses and holds follow-ups until the records agree.

## Try it

1. Open file 2048. Inspect the pending REST request, then choose **Retry sync**. Both records should show Received and the client reminder should change from On hold to Cancelled.
2. Retry file 2053. The first update succeeded but its confirmation went missing. The activity log records the skipped write.
3. Turn on **Work offline**. Open 2051 and choose **Mark received**. Only the internal status changes. Clear **Work offline** to sync pending receipts together.
4. Open 2050. The newer Zoho edit requests a replacement statement. Choose **Keep Zoho status** to retain the request, or **Keep app status** to confirm the receipt. A batch sync leaves this decision to the broker.
5. Use the file filter or **Selected file only** to narrow the view. **Export log** downloads the entire activity history as CSV. **Reset all** restores the original six files.

## Implementation

The [sync module](repo/sync.mjs) separates app state from the local CRM record. It compares the existing value before preparing a PUT and checks the last observed modification time at write time. A mismatch pauses the update for review. No client details or documents enter the request.

The browser stores the queue in session storage for the current tab. With storage disabled, changes remain in memory. A service worker caches the project and fonts for offline use after the first online visit. Open the full-screen page before testing an offline reload. The cache is scoped to this tool. Only local records change. Nothing is sent to a CRM or client.

## Verification

From this directory run `node --test repo/sync.test.mjs` with Node.js 24. Serve the parent company directory over HTTPS or localhost to exercise the offline behaviour. No packages, account or access token are required.
