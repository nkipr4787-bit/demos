# Release readiness

Government and Defence teams need to know what went into a release. This page checks a software change before release: tests, security scan, review approval, the commit the build came from and the change record. It holds the release when any check fails and names the check.

## Try it

1. Choose **Check release** with the opening details. The change is ready to release.
2. Choose **Failing test** to hold it on 47 of 48 tests.
3. Choose **Build from another commit** or **Only author approved** to see other holds.
4. Change a detail. The last result clears until you check again.

## Logic

The change, commits and records are made up for this page.

Run `node --test repo/release.test.mjs` from this directory.
