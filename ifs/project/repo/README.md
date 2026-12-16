# Member Contribution Review API

This small FastAPI service runs the same 12% comparison as the browser prototype. It uses fictional sample cases from sample_cases.json and has no database or external service.

## Run locally

Use Python 3.11 or newer. Install the dependencies with:

    python -m pip install -r requirements.txt

Start the API from this directory:

    uvicorn app:app --reload

Run the tests:

    pytest -q

The health endpoint is GET /health. The comparison endpoint is POST /compare. A request needs a sample member reference, employer reference, quarter, ordinary-time earnings and the contribution recorded. The response includes the expected amount, the apparent shortfall and a boolean flag.

## Example request

    curl -X POST http://127.0.0.1:8000/compare \
      -H 'Content-Type: application/json' \
      -d '{"member_ref":"Member M-208 (sample)","employer_ref":"Employer B (sample)","quarter":"2025-26 Q1","ordinary_time_earnings":"7800.00","contribution_received":"750.00"}'

The expected reference amount is $936.00 and the apparent shortfall is $186.00.

## Scope

This is a quarterly illustration for sample periods ending by 30 June 2026. It multiplies ordinary-time earnings by 12%, rounds to cents, and flags a positive difference after subtracting the contribution recorded. It does not determine eligibility, legal liability, payment timing, fund allocation or exceptions.

The Australian Taxation Office says Payday Super applies from 1 July 2026. The rate remains 12%, but post-June 2026 calculations use qualifying earnings and payday records. Replace this historical comparison with the applicable current rules before using any real records.

Status changes in the HTML prototype are held in browser memory and reset on refresh. The API does not store or transmit case data. All member and employer references and audit events are fictional sample data.
