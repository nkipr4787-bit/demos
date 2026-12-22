# Order sync

An integration should not pass on a record with a missing customer code or a total that doesn't match. This page maps store orders to accounting invoices, then checks each record before it is ready. Records that fail stay held with the reason next to them.

## Try it

1. Choose **Run sync**. Clean orders are ready. SO-3003 has no account code, SO-3004 has lines that add to 50.00 against a 55.00 total, and SO-3005 has a date in the wrong format.
2. Choose **Send SO-3001 again** to see the duplicate held.
3. Pick an order, set a new total and choose **Apply total** to see the total check respond.
4. Choose **Reset** to restore the opening orders.

## Logic

The orders, customers and account codes are made up for this page.

Run `node --test repo/sync.test.mjs` from this directory.
