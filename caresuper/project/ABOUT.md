# Member page builder

I built this tool to test a contribution page before adding it to a reusable template. It lets an editor compare two button labels and check how a member would see a genuine zero, a payment or a loading error.

## Try it

1. Open **Monthly summary**. Switch the preview from **No payments** to **Two payments**. The total changes from $0 to $360, made up of $320 from an employer and $40 from the member.
2. Choose **Load error**. The November amounts disappear and a screen reader receives a status message. **Try again** restores your last selection. Change back to **No payments** and retry the same test.
3. Switch **A** to **B**. Both buttons open the same three previous months. Only the wording changes. The controls let you compare the two versions locally. They do not collect visits or declare a winner.
4. Move **Page heading** down one place. Choose **Run checks**, inspect the heading result, then move it back up and check again.
5. Add the **12-month chart** or choose **Year in review**. Run the checks to see how the chart changes the element count. Remove it and check again.
6. Choose **Payment support** for a different set of components. Removing the history button pauses the A/B controls until you add it back. **Reset all** returns to the original monthly page.

## Checks

The [builder](repo/builder.mjs) uses fixed records and a separate failure state. All changes stay in the current tab. There is no connection to a fund account, Sitecore or a CRM.

The [browser checks](repo/inspect.mjs) inspect the assembled article. They look for a single heading first, measure the lowest visible text contrast against the solid background and check for named buttons with 44 × 44 pixel targets. The contrast threshold is 4.5 to 1. These focused checks leave keyboard, screen reader and usability testing to a person.

I set local limits of 2,048 UTF-8 bytes of component HTML, 60 descendant elements and 16 ms for layout. The last figure is the median of five timed insertions and forced layouts at the preview width. It varies by browser and device. It excludes downloads, surrounding controls and painting. Changes clear previous scores until you run the checks again.

## Verify

Serve the site over HTTP and open this directory. From here, run `node --test repo/builder.test.mjs` with Node.js 24. The tests cover component order, payment states, retry markup, button variants, chart values, colour contrast and check thresholds. The browser imports the same module as the tests.
