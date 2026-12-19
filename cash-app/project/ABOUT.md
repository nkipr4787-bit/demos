# Can a retry place a second hold?

Send two requests together, then check the ledger and event log.

## How to use it

Start with an active card and $100.00. Everything runs in the current browser tab. Reset or reload to clear the account. All IDs and amounts are local working records.

1. Choose **Send two together**. Both requests should refer to A001. Check **Ledger** for one $24.00 hold and $76.00 available.
2. Keep the key and change the amount. **Send once** should show a key conflict without changing the original hold.
3. Reset, select **Drop the first reply**, then choose **Send once** twice. The first response is lost at the till. The second returns the stored decision. Open **Runbook** for the checks to make before retrying.
4. Reset, enter 60.00 and select **New key for the second request**. Send both together. The first reserves $60.00. The second exceeds the remaining balance.
5. In **Ledger**, release a hold to restore the available funds or settle it to post the purchase. Settlement uses the funds already reserved. A closed hold cannot be closed twice.
6. In **Events**, pause delivery. Start a new payment with **New key** and return to **Events** to compare the two totals. Resume delivery, then replay the last event. The consumer counts the repeat and applies the change only once.
7. Lock the card or issue a new one. Try a fresh payment before and after activation or unlocking. A new payment needs a new key because even a decline is remembered.

## How it works

The account uses integer cents. For each card and key, the first request reserves a promise before it yields. Concurrent requests for that amount join the promise. The balance check, ledger update and event append run together on the browser’s single thread. Separate keys represent distinct purchases. The ledger stays authoritative while delivery is paused. A separate consumer tracks the amount held by applying each event ID once.

This model covers one account in memory. It has no external payment connection, cross-process locking, persistent storage or network settlement. All runbook actions refer to this model.

## Tests

Run `node --test` from `project/repo` with Node.js 22 or later. The tests cover overlapping requests, cent boundaries, conflicts, lost replies, card changes, competing purchases, hold closure and consumer recovery. Serve the site over HTTP to load the browser module.
