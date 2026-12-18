# Refund approval check

I built this around a question from a card kick-off. If a refund of $200 needs a person’s approval, what should happen at $200.01?

## Try it

1. Choose **$199.99**. The refund goes through without approval.
2. Choose **$200.00**, then **$200.01**. Both need a person’s approval.
3. Choose **$500.00** and **$500.01**. Senior review starts one cent above $500.
4. Type an amount such as 1,250.00 or an invalid value to see how the check responds.
5. Choose **Run tests** to run the acceptance tests against the same rules.

## How it works

The rules live in `repo/refund.mjs`. Amounts are converted to whole cents, so the boundaries at $200.00 and $500.00 are exact. Input must be a positive dollar amount with at most two decimal places. Commas are accepted only as thousands separators.

The limits come from my FinXL cover letter: a $200 refund needs a person’s approval, and at $200.01 the system still needs approval rather than treating the extra cent as a different case. The $500 senior review limit is a rule I added for this page so there is a second boundary to test. It is not a FinXL rule.

Everything runs in the browser. Nothing is sent anywhere, and reloading clears the history.

## Run locally

Serve the site root with `python3 -m http.server` and open `/finxl/project/`. From `project/repo/`, run `node --test`.
