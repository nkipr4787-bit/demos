# Approval check

I built this to look at a fault that depends on timing. Two reviewers open the same pending request, then both approve it. Which approval should the system keep?

## Try it

1. Leave **Check the version before approving** selected and choose **Send both approvals**. The first approval is accepted. The second is rejected because the request was already approved, and the log records both.
2. Switch to **Approve without checking** and send both again. Both are accepted, and the second overwrites the first.
3. Change which approval arrives first, or send one reviewer at a time with the single approval buttons.
4. **Reset request** starts again with request REQ-2041 at version 1.

## How it works

The logic is in `repo/approvals.mjs`. Each request has a status and a version number. With the check on, an approval is accepted only if the request is still pending and its version matches the version the reviewer read. An accepted approval raises the version. With the check off, every approval is written, so a later one can replace an earlier one.

This follows a test I wrote for Ops Inbox Agent, where two people approve the same request at once and the API accepts one approval, rejects the duplicate and logs the result. The request ID, reviewers and versions here are neutral records for this page. The page runs in the browser only and is not connected to any Saab system.

## Run locally

Serve the site root with `python3 -m http.server` and open `/saab/project/`. From `project/repo/`, run `node --test`.
