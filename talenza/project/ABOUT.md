# Enterprise integration monitor

I built this monitor to show staff when to retry a document lookup and when to ask an applicant for paperwork.

## Trace an application

1. Choose **Submit application** with file 1042, proof of address and **Time out on submission**. The API validates the form. The application service checks access and saves A-001. The data platform times out and the API returns HTTP 504.
2. Choose **Retry lookup**. The service reads A-001 and finds the document. The totals show two API calls and one application. Open **API response and audit log** to compare the POST and GET.
3. Select **Respond immediately**, change the document to proof of identity and submit again. File 1042 has no matching document. A completed lookup returns HTTP 200 and tells staff what to request. File 5173 has proof of identity.
4. Submit 2086 for a restricted file or enter three digits to test validation. Check where the trace stops. Neither request creates an application.
5. **Reset all** clears the session, including any pending work.

## Check a release

Choose **Run pipeline**. The worker builds the selected change, runs three integration tests and three security checks on separate records, then activates a passing build in this tab. The next API response carries its build number.

Try **Report timeouts as missing files** to break the timeout test. Try **Log file numbers** to fail the audit check. Each failure keeps the last passing build active. Choose **Offer a retry on timeout** to restore the passing change.

## Implementation and verification

The [application service](repo/integration.mjs) uses the Fetch request and response types inside a [web worker](repo/worker.mjs). POST /applications accepts only a four-digit file number and a recognised document type. Each permitted pair maps to one application. GET /applications/{id}/document repeats only the read. The [pipeline](repo/pipeline.mjs) runs the same handler with each proposed configuration.

The platform holds neutral records in memory. The request URLs are handled inside the worker. There is no network submission, government connection or external deployment. Each tab starts fresh. Reduced motion removes the pauses between trace stages.

Serve the site over HTTP and open this folder. From the project directory, run `node --test repo/integration.test.mjs` with Node.js 24. The tests cover the request sequence, concurrent submissions, denied access, validation, retries, audit fields and all release decisions.
