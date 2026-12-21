# Security response library

I built this tool to check whether a customer security answer is still safe to reuse. Eight questions draw on seven library entries. Each entry has an owner. A change to a shared answer affects every linked question.

## Review the access policy

1. Open [the library](./) over HTTP. Select Q01 or Q05. Both use the same answer. The earlier reply says managers check access once a year. Version 3 of the policy requires a quarterly check.
2. Select **Assign to owner**. Filter by **With owner** to see both questions. This records an assignment in the current tab and sends no message.
3. Select **Review as owner**. Compare the proposed wording with the current policy. Choose a date after 21 December 2026 and tick the confirmation box. Select **Approve both replies**. The number of ready replies rises from three to five.
4. Select **Export ready replies** to download the question IDs, questions and approved wording. The export always covers the full queue. **Withdraw approval** on either access question and export again to see both replies removed.
5. Try Q03 to renew an overdue review. Q04 requires a source cleared for customer use. Q07 has no source. Both can go to their owners, and neither can be approved with the evidence available.
6. Select **Show all** in the audit log to inspect earlier decisions. A question link opens its current record. **Export log** saves the complete decision sequence separately from customer replies. **Reset all** restores the original queue and history.

## Boundaries

The records are fictional. They use a fixed work date of 21 December 2026. Questions are linked to their entries in advance. The [decision rules](repo/library.mjs) compare the approved wording and version to the current source record, check permission to share and check the review date. Only the recorded replacement text can receive approval. The owner checks the meaning of the text.

The owner control lets one person exercise both sides of the workflow. It does not authenticate staff or contact another system. The audit log is held in memory. Reloading clears it and opening a separate tab starts a fresh session. There are no external calls, accounts or customer records.

## Run locally

From the Equifax directory, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/project/`. Run the checks from the same directory.

```sh
node --test project/repo/library.test.mjs
python3 -B _pitch/verify.py
```

The first command uses Node’s built-in test runner. The second uses Python, Playwright, Chrome and ffprobe. It also runs the Node tests. Set `CHROME` to the browser executable if needed.
