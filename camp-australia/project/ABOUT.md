# Two taps, how many bookings?

Drop the first reply, retry the booking and check what the family receives.

Select a child and a session. Tap twice sends the same request twice. With the first reply dropped, the service still records the booking and publishes a confirmation event. Retry last request uses the same reference. A fresh tap gets a new reference, even if the details match.

Replay the last event to exercise the confirmation check separately. Change the child or session to create another booking. Reset clears this tab. All records are local and no messages leave the page.

The service stores one booking per child and session. It rejects changed details under a used request reference. Each booking creates one event, which the consumer processes once. Browser calls run sequentially. A deployed service would need persistent unique keys, a transaction covering the booking and event, and durable tracking of delivered confirmations.

Run `node --test` in repo to test the same service the page uses.
