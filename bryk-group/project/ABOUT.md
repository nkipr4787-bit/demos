# Prompt & Threshold Regression Harness

I built this tool to check whether a prompt change sends a refund to the wrong reviewer.

## Compare decisions

1. Open request 02. V1 drops cents, so it sends $200.01 to standard review. V2 keeps 20001 cents and cites R2 for senior review. Open request 01 to check equality.
2. Change the AUD limit or choose **At or above the limit** and run the tests again. The first three messages use the limit, one cent over and one cent under. The other requests exercise ambiguous amounts and routing.
3. Select **Add a request** to enter a message and the expected review path. Supply a positive amount for standard or senior review. Use a dollar sign or AUD in the message. Custom expectations stay fixed when the policy changes.
4. Inspect **Prompts and approval policy** for the exact instructions and clauses. A pass requires the expected extracted amount and policy clause. New failures count requests that passed V1 and failed V2. Resetting removes added requests.
5. **Export JSON** includes the messages, both prompt instructions, active rule and results across all filters. Use neutral text. Nothing is sent to a server.

## How it works

The [local evaluation module](repo/harness.mjs) implements two prompt instructions as deterministic parsers. It recognises refund and delivery keywords, with manual triage for other requests. V2 expects a single positive AUD amount with up to two decimal places. The policy check operates on integer cents. Neither parser calls a hosted model, issues refunds or reads a real inbox.

For a client deployment I’d use Azure AI for extraction and an Azure Function for the policy. The [Python release check](repo/check.py) independently recalculates decisions from the exported fields and checks the required test cases. A non-zero exit blocks a release when used as a required check.

## Verify

Serve the site over HTTP and open this folder. From this directory run the following commands with Python 3 and Node.js installed. Put the exported file in the working directory for the last two commands.

```sh
node --test repo/harness.test.mjs
python3 -B -m unittest discover -s repo
python3 repo/check.py refund-checks.json v2
python3 repo/check.py refund-checks.json v1
```

With the initial policy V2 passes all eight cases. V1 fails four, so the final command deliberately returns a failure.
