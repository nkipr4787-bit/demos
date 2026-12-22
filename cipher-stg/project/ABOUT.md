# Football match centre

I built this page to show how a fan can tell when the score is late, even if both teams are still on zero. It also compares two ways to enable goal alerts.

## Try it

1. Start with Northside v Bayside. Choose **Inspect match feed** to see the missing score. **Next update** fetches a confirmed 0–0. Select **Show match stats** to return to the probabilities.
2. Leave A selected. Choose **Turn on alerts** and cancel once, then confirm on the next attempt. Advance to 22 minutes. The scoreboard announces Northside’s goal.
3. Advance to 28 minutes. The new score is missing, so the board keeps 1–0 and shows the time of the last confirmation.
4. Choose B and turn on alerts with one tap. Advance to 63 minutes for Bayside’s equaliser. Compare the started and enabled counts. **Reset** clears both versions.
5. Step through full time and replay the match, or choose Riverside v West End for a different result. **Run checks** inspects the current view. Open full screen to measure load time if the browser withholds it in the embedded view.

## How it works

The [SvelteKit route](repo/src/routes/api/matches/) generates 12 read-only JSON responses from [two fixtures](repo/src/lib/fixtures.ts). Each update makes a relative HTTP GET request to `api/matches/{id}/{sequence}.json`. A static server can serve the whole project. The browser needs JavaScript and HTTP access to the files.

The [TypeScript code](repo/src/lib/match.ts) checks the match ID, sequence, minute, score pair, shot counts and percentages before updating the view. Missing scores keep the last confirmed pair. An invalid response or failed request leaves the previous record intact and offers a retry. A goal alert requires a single goal increase for one team while the other score stays the same. All match data and outcome probabilities come from the local records.

[Goal alerts](repo/src/lib/Alerts.svelte) count attempts when someone starts enabling alerts. A counts a completion on confirmation and B counts one on the first tap. Switching versions turns alerts off. Counts stay in memory for the current match and reset when the match changes or the page reloads. There is no push subscription, external tracking or estimate of which version wins.

[Accessibility checks](repo/src/lib/Checks.svelte) inspect control names, the score’s live region and horizontal overflow. They cover only those conditions. The same component uses web-vitals to observe the browser’s actual LCP, INP and CLS for this visit. Readings update as the browser reports them. The [Web Vitals guidance](https://web.dev/articles/vitals) sets the good thresholds at 2.5 seconds, 200 milliseconds and 0.1 respectively. A single visit cannot establish the 75th percentile across visitors.

## Verify and rebuild

With Node.js 24 in `project/repo/`, run `npm test` to test the score rules and both alert flows. Run `npm ci`, `npm run check` and `npm run build` to produce the static SvelteKit and Tailwind CSS files in `repo/build/`. The contents of that directory correspond to `project/index.html`, `project/app/` and `project/api/`. The page shares the parent directory’s theme, type and logo. [Dependency notices](repo/THIRD-PARTY-NOTICES.txt) accompany the build.
