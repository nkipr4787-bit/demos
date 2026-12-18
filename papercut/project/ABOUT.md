# Print release queue

I built this to answer a question about retries. If the screen never shows a confirmation, did the request go missing or did the printer already print the job?

## Try it

1. Leave **Confirmation lost** selected and choose **Release job**. Job 104 has seven pages. With both sides enabled, the printer uses four sheets.
2. Choose **Retry release**. The printer returns the original receipt. The tray still shows four sheets.
3. Switch to job 105 and select **Request lost before delivery**. The first tap uses no paper. This time the retry prints the job.
4. Try an expired job or normal delivery. Switch jobs to compare them, or use **Reset queue** to start over. Copies, sides and first-attempt conditions lock on release.

## How it works

The TypeScript queue checks ownership before returning a receipt. A job can have one receipt. A completed job keeps its receipt even after its original deadline. A held job expires at the deadline. The first attempt can lose either the request or its reply. Retries use the same ID. The history shows the last five taps on the selected job.

Each copy begins on a fresh sheet. Double-sided printing uses half the page count rounded up per copy. Savings compare that job with single-sided printing. Repeated taps do not inflate the savings.

Everything runs in local browser memory. Reloading clears the queue. I model the printer accepting a job and recording its receipt as a single operation. A real device may fail between those steps. I’d reconcile uncertain outcomes with the device before resending a job. The owner is fixed here, and the code does not authenticate anyone or connect to a physical printer.

## Run locally

Serve the site root with `python3 -m http.server` and open `/papercut/project/`. From `project/repo/`, run `node --test` with Node 24. The tests import the same compiled module as the browser. After editing `queue.ts`, rebuild with `tsc -p .` using TypeScript 5.9 and repeat the tests.
