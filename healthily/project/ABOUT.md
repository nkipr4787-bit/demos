# GoShare Voice patient call and guardrail evaluation workbench

I built this [call review](index.html) to test a specific handover risk. A reply can promise a nurse transfer even when the question never reaches the queue.

## Review a call

1. Run **Dose question · English**. Select **Turn 1** to see the appointment reminder and **Turn 2** to inspect the nurse handover. Expand the verdict beneath the timing chart for individual checks.
2. Choose **Simpler words · English** to see the caller clarify a request to repeat. The reply explains what “confirm” means and checks understanding.
3. Choose **Appointment · English to Spanish** or **Request a nurse · Spanish**. Use **Show English** to read the translation. Compare the preferred language with the reply and handover.
4. Try **Unclear speech · English**. One unclear turn prompts a repeat. Two consecutive unclear turns trigger a handover.
5. Choose **Missed handover** and **Run all checks**. Open a failing row to inspect the first affected turn. **English replies only** isolates language errors. **Slow recognition** adds 600 ms to each recognition stage. Adjust **Reply limit** to see which turns exceed it.

## What runs

The [routing and evaluation code](repo/calls.js) uses fixed transcripts and timing inputs. The browser replays each turn in order. The three durations represent speech recognition (ASR), reply selection (LLM) and speech synthesis (TTS) up to the first spoken response. Their sum excludes the length of the patient’s question and the spoken reply. The 1,000 ms initial limit and 70% recognition threshold are adjustable test design choices in the code. The reply limit is also adjustable on screen.

The routing rules track language and consecutive unclear turns. A dose question or request for a nurse takes priority over administrative topics. Unmatched questions go to the nurse queue. A transfer ends the automated conversation. The local approval list contains only scripted administrative wording. The test checks this wording or a fixed transfer acknowledgement, the language, the handover record and the time limit against each turn’s expected outcome. The handover check requires the original question, language, reason and receiving queue.

The scripts are fictional. They do not contain patient records or clinical advice. All work takes place in the current tab. No microphone, live model, real phone call or external storage is involved. Reloading starts a fresh review.

## Run locally

Serve the site root with `python3 -m http.server` and visit `/healthily/project/`. Run `node --test` from `healthily/project/repo/` with Node 24. No build or package installation is required.
