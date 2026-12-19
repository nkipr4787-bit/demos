# Healthily · Voice AI Engineer · Melbourne VIC

## Brand

I used the 3× header artwork from [Healthily’s home page](https://healthily.com.au/). The [original PNG](https://healthily.com.au/wp-content/uploads/2016/10/logo_big.png) is 800 × 168. I saved it unchanged as [logo.png](logo.png), SHA-256 `5e0a5f8dff835ab1275acb7db59b5f45f35c6099cb756841ccbd9b25a0c7f25b`. The [site icon](https://healthily.com.au/wp-content/uploads/2016/10/logo_icon.png) is also unchanged.

The site links to [Scalia’s main stylesheet](https://healthily.com.au/wp-content/themes/scalia/style.css?ver=7.2) and [Healthily’s theme settings](https://healthily.com.au/wp-content/themes/scalia/css/custom.css?ver=7.2). The latter sets heading type on lines 267–326, body type on lines 500–528, and text and link colours on lines 1825–1898.

- The theme uses #384554 for body text, #4C5867 for headings, #0093DD for links, #F1F5F8 for pale backgrounds, #D2DAE1 for rules and #FFFFFF for white. The home page also pairs #0093DD with #00AAFF in its icons. The original logo contains #0093DD blue, #68B930 green and #4C4C4C grey.
- I used the blue and green for illustrations, dividers and timing bars. I darkened the interactive blue to #006BA1 for legibility. It gives 5.80 to 1 contrast against white and 5.30 to 1 against #F1F5F8. #384554 on white gives 9.78 to 1. I used #788795 for input outlines and #A13028 for failed checks, which also have text labels.
- Healthily’s [Google Fonts link](https://fonts.googleapis.com/css?family=Roboto:300,100%7CSource%20Sans%20Pro:300,300italic%7CRoboto%20Condensed:300,regular&subset=greek-ext,latin,vietnamese,latin-ext,cyrillic-ext,cyrillic,greek&ver=7.2) includes Roboto Condensed for headings, Source Sans Pro for body copy and Roboto for navigation. I used the two content families locally and increased the weights from light for smaller screens and video. I downloaded [Roboto Condensed](https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@300;400;500;600&display=swap) at 400 and 500, and [Source Sans Pro](https://fonts.googleapis.com/css2?family=Source+Sans+Pro:wght@400;600;700&display=swap) at 400 and 600. Both ship under the SIL Open Font License. I included the [Roboto Condensed licence](roboto-ofl.txt) from [Google Fonts](https://github.com/google/fonts/blob/main/ofl/robotocondensed/OFL.txt) and the [Source Sans Pro licence](source-ofl.txt) from [Adobe](https://github.com/adobe-fonts/source-sans/blob/release/LICENSE.md).

## 90-day plan

The [SEEK Voice AI Engineer posting](https://au.seek.com/job/96563879) identifies the role and Melbourne location on lines 3–9 of the saved copy, `applications/2026-12-19/Healthily/job_description.txt`. The references below use that file’s line numbers, including blank lines.

- **Days 1–30** draw on *About Healthily*, lines 23–27, *The opportunity*, line 37, and *Quality assurance and continuous improvement*, lines 60–64. The job covers multilingual conversations, health literacy, collaboration with clinicians and content specialists, and analysis of transcripts and performance. I chose to start by marking unclear replies and measuring pauses.
- **Days 31–60** draw on *Conversational AI and intelligent agents*, lines 43–48, and *Voice AI engineering and infrastructure*, lines 52–55. These cover prompt optimisation, retrieval-augmented generation, conversational context, speech and latency. A bilingual appointment reminder is my proposed first deliverable.
- **Days 61–90** draw on *Conversational AI and intelligent agents*, line 47, and *Quality assurance and continuous improvement*, lines 60–64. The duties cover guardrails, human escalation, automated evaluations and unexpected replies. Routing dose questions to a nurse and running transcript checks before release are my proposed tests. The ad gives no rollout timetable or performance target.

## Product and working records

[Healthily’s GoShare Voice overview](https://healthily.com.au/gosharevoice-2/) covers patient education in a preferred language, appointment reminders and checks for understanding. [The Western Sydney launch announcement](https://healthily.com.au/gsvlaunchwslhdpartnership/) describes multilingual calls, literacy barriers and transfer to a healthcare provider. [The Westmead study](https://healthily.com.au/aicolonoscopyprep/) describes nurse involvement and clinical oversight during procedure preparation calls.

I wrote the [workbench](project/ABOUT.md) scenarios, the English and Spanish wording, the local list of approved replies, the routing rules and the timing inputs for testing. Approval means a match against that local list. Healthily has not supplied or signed off the scripts. The durations, confidence values and limits are test inputs. They do not measure product performance. The tool uses no patient data, clinical service or telephony connection.

## Portrait and film

I copied `demos/_assets/nathaniel_800.jpg` without editing it. The SHA-256 of [nathaniel.jpg](nathaniel.jpg) is `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The pharmacy shift responsibility at Direct Chemist Outlet Harpley, contact details and immediate availability come from the candidate facts in `demos/FRAMEWORK.md`.

I used the requested 22-second cut with the shared Playwright, Canvas and FFmpeg renderer. The opening lasts two seconds. The illustrations then change every two seconds while each main message remains for four. The final contact card lasts four seconds. [The film](film.mp4) is silent H.264 at 1920 × 1080, 30 frames per second. The [poster](poster.png) uses the opening frame and the [GIF](preview.gif) covers the first eight seconds.
