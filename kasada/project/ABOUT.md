# Quiet feed or failed run?

Replay a scheduled collection and see which sources need another run.

Choose a run history. Each history starts at 09:00 with three fictional sources. The table distinguishes a successful empty response from a missed start, a timeout or a denied read. The last reply shows the most recent successful collection for that source. Unknown means there has been no successful response for this run.

Set the next reply, then start a missed job or retry a timeout. After an access failure, mark read access as restored before retrying. This changes only the local exercise. Replaying a successful job uses the same records again. Alert IDs are shared across sources, so the log shows which IDs were counted once and which were skipped.

Reset restores the chosen history. Download the run log as JSON for review. Times, permissions, alert IDs and replies are local test data. Nothing connects to AWS or sends alerts.

Run `node --test` in repo. The page and tests use the same collection logic.
