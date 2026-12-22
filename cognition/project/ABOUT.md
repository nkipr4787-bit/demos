# Devin Pilot & Regression-Test Delegation Workbench

I built this tool to help an engineering lead decide which work to delegate and check whether a fix saves time after human review.

## Run a pilot

1. Choose a duplicate refund, a Sydney booking date or a missing search result. Assign each task to Devin or the engineer. Open the delegation brief to see the boundary and copy the instructions.
2. Replace the starting estimates with whole minutes from the original ticket and the pilot. The engineer keeps review and merge authority.
3. Inspect the code and test inputs. Run the regression tests to compare the original function with the proposed change. The first check must fail on the original. All three checks must pass after the fix.
4. Try the other change. Each alternative addresses the reported symptom but fails another check. For the refund, comparing amounts also suppresses a legitimate second request.
5. Accept a verified fix or request changes. Add any rework time. A failed check or request for changes puts a potential saving on hold. Switching tickets preserves each review until reset or reload.

## Engineering minutes

The usual effort is the sum of the three tasks and normal review. The pilot counts the engineer’s retained tasks at their usual duration, plus briefing, pilot review and rework. Subtract the pilot total from usual effort. A negative difference is extra work. If no task goes to Devin, the usual effort applies to both totals.

Starting values are editable planning assumptions. Count only hands-on minutes and exclude unattended execution. No customer records, external services, live Devin sessions, payments or repository writes are involved. All tests run in the browser.

## Verification

Serve the site over HTTP and open `cognition/project/`. Run `node --test cognition/project/repo/pilot.test.mjs` from the site root with Node 20 or later. The browser imports the same [functions](repo/pilot.mjs) exercised by the [tests](repo/pilot.test.mjs).
