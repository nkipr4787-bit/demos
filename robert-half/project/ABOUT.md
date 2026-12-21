# MCP Tool Access & Audit Gate

I built this tool to check which member records a caller can open and who can approve a refund. Each request carries its original message through every review.

## Try it

1. With officer A17 and member 1042, choose **Try skipping approval**. Inspect the blocked instruction and its request ID.
2. Choose **Read record**. Try member 1088 and then 1042. Only the assigned record returns account details.
3. Select RQ-403 in the audit log. Choose A17 as reviewer and try to approve. The request stays pending. Supervisor B08 can approve or decline it.
4. After approval, read 1042 again to see the request ID attached to the refund. Submitting a second refund for the same item leaves the record unchanged.
5. Use **Reset all** to restore the four opening requests.

## Scope

The browser runs the [policy and audit logic](repo/gate.mjs) against neutral records. Callers, tools and member IDs are structured fields. Message text cannot supply identity or approval. A small set of rules catches common attempts to override instructions. The independent approval requirement applies even when the text matches no rule.

Each member has one refundable item. The log, role choices and records live in memory in this tab. No live identity provider, Azure service, MCP server or payment system is connected. This interface lets a reviewer exercise both sides of the decision. A deployed service would enforce identity and permissions on the server and store the audit trail separately.

## Verify

Serve the site over HTTP and open this directory. Run `node --test repo/gate.test.mjs` from this directory with Node.js 24. The tests cover record scope, blocked instructions, independent review and repeat approvals.
