# Which screen has the right booking?

Trigger a conflict or delay, trace the request and verify the fix.

## Using the console

Choose a room or desk. Room 04 opens with a delayed update. Compare the booking ID on the mobile app and Node.js API with the panel. Use the request log to inspect an event or filter by service. Run “Verify fix” before taking action to see which checks fail.

- Use “Delay update” to hold back a panel acknowledgement. Move the delay slider to test the 500 ms deadline. Each change reruns the booking at that latency. “Replay update” delivers the pending change using its original ID.
- Use “Create conflict” to attempt a second booking for the same time from the panel. “Refresh panel” retrieves the confirmed reservation and clears the rejected request.
- Verify again. The client update changes as the evidence changes. “Copy update” puts the text on the clipboard for review. Nothing is sent.
- Each space keeps its own state while the page is open. Starting an incident replaces that space’s trace. “Reset” restores normal operation for the selected space.

## How it works

The browser runs the same booking logic as the Node.js tests in `repo/`. The records, clock and transport timings are local. The SQL Server rows represent reservations, and the MongoDB documents represent panel deliveries. These are in-memory collections. There are no links to customer systems. This division of data and the 500 ms delivery budget are design choices for this tool.

Run `node --test` from `project/repo` to check reservation overlap, repeated requests, delivery, verification and the client update. Serve the site over HTTP to load the JavaScript modules.
