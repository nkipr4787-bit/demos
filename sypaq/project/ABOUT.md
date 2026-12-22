# Pre-flight checks

A launch should not go ahead on a weak GPS fix, a low battery, strong wind, a dropped control link or a missing flight plan. This page lets you change each reading and run the checks. It clears the launch only when every check passes, and names each reading that failed.

## Try it

1. Choose **Run checks** with the opening readings. The result is cleared to launch.
2. Choose **Low battery**. The battery check holds the launch and shows 24% against the 30% minimum.
3. Choose **Link dropped** or **Weak GPS** to see other holds.
4. Change a reading. The last result clears until you run the checks again.

## Logic

Limits are inclusive. Several faults are reported together. The aircraft, readings and limits are made up for this page.

Run `node --test repo/preflight.test.mjs` from this directory.
