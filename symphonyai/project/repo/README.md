# Ownership Watch

An analyst has a customer profile and a newer registry extract. This comparator checks the references, dates and share counts before deciding whether the two documents show a different ownership fraction.

## Run locally

Use Node.js 20 or newer. The module and fixtures work offline without installing packages.

```sh
node demo.js Marlowe
node demo.js "KYC 044"
node demo.js "KYC 045"
node --test
```

Omit the argument to replay all 18 sample cases. The browser runs the same comparison functions. Edit a copy of `cases.json` to trial another set of records and keep the original test fixtures for regression checks.

## Analyst walkthrough

- KYC 042 shows Mira Voss holding 200 of 1,000 shares on page 4 of the customer profile and 450 of 1,000 on page 2 of the registry extract. Expect `change` and a delta of +25 percentage points. The browser drafts a request for the current share register.
- KYC 044 doubles both counts. Expect `match` because the fraction is unchanged.
- KYC 045 has more shares held than issued. Expect `hold` with a reason for review.

## Interface and limits

`compare(profile, extract)` expects two objects containing entity and holder identifiers, an ISO calendar date, held shares and total shares issued. Counts are non-negative integers up to 12 digits and the issued total must be positive. Cross multiplication uses BigInt before converting to a display percentage. An identity mismatch or an extract dated on or before the profile triggers a hold.

These fictional records represent one share class per company. The prototype assumes structured input and verified identity references. It does not verify documents, calculate indirect ownership, apply regulatory thresholds or update a bank profile. Approval in the browser records a local decision and keeps the case open.

Concept by Nathaniel Gaitho · Sample data only.
