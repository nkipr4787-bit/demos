# Which wing needs a closer look?

Compare two dates and save what you spot, even without reception.

## How to use it

Choose the two captures from Camera 01 or scrub either date. Play the time-lapse to move through the weeks after the first date. Check progress to compare the visible floors against the plan. Add a finding to a field note, edit it and save. Reconnect to move queued notes into the local site record.

## Camera and progress check

The 13 weekly views are original canvas illustrations. West is on the left. East is on the right. On a narrow phone, use “Enlarge views” to stack the captures, then “Side by side” to compare them again. If one date crosses the other, the second control moves to keep the pair in chronological order. Playback moves the later view to the end of the series. Starting from the last pair replays the full series.

The camera stays fixed. Its plan adds one floor per wing every fortnight. The opening pair compares 1 and 29 October. West goes from two to four floors. East stays at two against a target of four. Move the later date to 26 November to see both wings reach six.

The check reads pixels from both canvases. It fits a nearest-neighbour classifier to separate reference drawings, using three variations per height and wing. It compares 96 local brightness readings per wing with those references. The classifier receives no capture date or schedule. The schedule enters only after the count. A low count prompts a site check. An unfamiliar view or a decreasing count prompts a camera check. This method is specific to the illustrated camera position and has no measured performance on real sites. A flag alone cannot establish a delay.

## Field notes

Notes retain both capture dates. The queue starts offline. Reconnect to simulate delivery, or go offline during delivery to interrupt it. Each saved note has a persistent key. Retrying changes the state of that same record. Notes use browser storage on this device. No note or image is sent to a server. The embedded view and separate tab share saved notes for the same origin. Delete individual records when finished. Drafts live in the open page only.

Once the full-screen tool loads successfully on HTTPS or localhost, a service worker caches its files for offline reopening. The surrounding application page and film require a connection.

## Checks

Run `node --test` from `project/repo`. Serve the site over HTTP on localhost to test the module imports and service worker. In the tool, check the opening pair, add the east wing finding, save offline and reload. Reconnect, interrupt delivery, then reconnect again. Confirm that the same note appears once with its original dates.
