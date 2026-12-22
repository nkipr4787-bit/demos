# Coles 360 audience builder

I built this tool so a campaign planner can see which rule excludes shoppers and check the size of the comparison group before publishing.

## Try it

1. Start with coffee buyers who made at least two purchases in 30 days. Of 144 matching shoppers, 126 opted in. The 10% control group takes 13, leaving an estimated reach of 113.
2. Select **Try zero matches**. Nobody bought coffee five times in seven days. Reach is zero and the prior figures have no denominator. **Run checks** explains why publishing is blocked.
3. Select **Reset rules** and choose **VIC**. Run checks again. The control group has four shoppers. Change the allocation to 15% to set aside six and reach 34.
4. Give the segment a unique name, run checks and select **Publish segment**. The snapshot stays in this tab until reload. Download its rules and totals as JSON. Changing a rule clears the checks and leaves the published snapshot intact.

## How it works

[shoppers.json](shoppers.json) holds 360 neutral records. Each ID has a state or territory, an opt-in flag and purchases recorded as days ago, category and Australian cents. The app loads the file once using Fetch. Missing or invalid data offers a retry. A pending request never displays a reach of zero.

The [TypeScript calculations](repo/audience.ts) count each shopper once. A 30-day rule includes days 0–29. The baseline then uses days 30–59. The prior purchase rate counts eligible buyers in the same category during that earlier period, divided by everyone eligible today. Prior average spend divides the earlier category spend by the same group, including shoppers who spent nothing. Both measures include the control group.

The allocation rounds to the nearest shopper and uses neutral ID order for reproducibility. Publish requires a unique name, at least 20 shoppers in reach and at least five in the control group. These are local planning choices. No campaign leaves the browser.

## Verification

Serve the company folder over HTTP and open `project/`. The compiled [React interface](app.js) runs locally. Its [source](repo/app.tsx) uses the same calculations as the [tests](repo/audience.test.mjs). The [MIT notice](repo/React-LICENSE.txt) covers React, React DOM and Scheduler.

In `project/repo/`, use Node.js 24 and run `npm ci`, `npm test` and `npm run build`. The build type-checks the source and writes the browser bundle. With Python Playwright and Chromium installed, run `python3 browser_test.py` for the 1440px and 390px flows. Set `CHROME` to a local Chrome executable if needed.
