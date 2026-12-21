# Would one more lesson change the result?

I built this course refund check to show how I’d turn a written requirement into a form, an API and a traceable SQL record. I used the [course purchase rules](https://synapvex.com.au/refund-policy) for SynapVex Learn. A request is within the three conditions when it comes in by day 30, the learner has completed at most 80% of the lessons and no certificate has been issued.

## Try it

1. Open the [workbench](index.html) over HTTP. Order 1042 starts on day 30 with eight of ten lessons complete. Choose **Add a lesson**. The result changes from 80% to 90%, and the log keeps both checks.
2. Open **View API request and response** to inspect the input, stored result, check number and UTC timestamp. Select a check number in the log to load that snapshot without adding another row.
3. Choose an order to load its original values. Edit the number of days or lessons, or tick **Certificate issued**, then choose **Run check**. Try day 31 with eight lessons completed on order 1042 to isolate the date rule.
4. Filter the log by outcome. **Export CSV** saves all matching rows across every page, newest first. Running another check returns the log to all outcomes.
5. **Run tests** checks the boundaries, errors and saved rows using a separate database. **Reset all** or a reload restores the four starting purchases.

## How it works

The [interface](app.js) passes Fetch API requests to the [handler](repo/refunds.mjs) in the browser. The [schema](repo/schema.sql) creates an in-memory SQLite database. A request carries an order ID, elapsed whole days, completed lesson count and a boolean for the certificate. The handler reads the course length from the purchase. It compares five times the completed count to four times the total so rounding cannot move a request across the limit.

| Request | Result |
| --- | --- |
| `GET /api/purchases` | Returns the four original purchases. |
| `POST /api/refund-checks` | Validates the fields and returns the saved row with status 201. |
| `GET /api/refund-checks` | Reads every check in descending ID order. |
| `GET /api/refund-checks?outcome=outside` | Filters in SQL. The other accepted value is `within`. |

Each valid submission creates a new record, including repeated checks of the same purchase. Bad input and unknown orders leave the log untouched. Day 30 is inclusive. The whole-day input assumes elapsed days are already known. The 36,500-day input ceiling is a validation guard. The four orders are local records without personal information. The tool handles paid courses only. It makes no payment or account changes.

I used [sql.js 1.13.0](https://www.npmjs.com/package/sql.js/v/1.13.0) with its [MIT licence](repo/vendor/LICENSE.txt). The JavaScript and WebAssembly files are local, so the workbench can keep running offline once loaded. Each tab starts its own database. GitHub Pages only needs to serve static files.

## Verification

Run `node --test` from `project/repo/` with Node 24. No package installation is needed. The [Node suite](repo/refunds.test.mjs) runs the [eight browser checks](repo/checks.mjs) and also verifies input errors, filtering, CSV output, exact comparisons and an HTTP round trip on a temporary loopback port. The HTTP test uses the same handler as the page.

From the company directory, run `python3 -B _pitch/verify.py` to check both layouts and refresh the page screenshots. The script uses Playwright, Chrome and FFprobe. Set `CHROME` if the browser executable lives elsewhere.
