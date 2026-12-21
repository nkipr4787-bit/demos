# Nathaniel Gaitho · Equifax · AI and Automation Engineer

Melbourne and Sydney · Security, Technology Governance & Compliance · J00179870

## Brand

I used the white artwork in the header of [Equifax Investor Relations](https://investor.equifax.com/). Equifax serves that header image and its stylesheet through CloudFront. The Australian homepage returned HTTP 403 to the download client.

- [Official SVG](https://d1io3yog0oux5.cloudfront.net/_0e46c2c839c25e1d9e374b2f1a70dc4c/equifax/files/theme/images/logo-header.svg) from the header’s `span.logo img` is saved unchanged as [logo.svg](logo.svg). The viewBox is 1410 × 255. Its SHA-256 is `c57f695b24cdbe1599db27172731cd244a90caa10c2c5370f9d4e913481653de`. The page and film display the white wordmark on dark backgrounds at the original aspect ratio.
- [Equifax theme stylesheet](https://d1io3yog0oux5.cloudfront.net/_0e46c2c839c25e1d9e374b2f1a70dc4c/equifax/files/theme/css/style.css) sets the header and mobile navigation to #981E32. It uses #9E1B32 in heading rules and charts, #333E48 for the page background, #424242 for text, #005A7A and #007298 for blue elements, and #FFFFFF and #F5F5F5 on light surfaces. Chart tints include #E7C6CC and #BFDCE5.
- The stylesheet sets body text and headings in Open Sans and uses Poppins for navigation. The page has no navigation menu. I used Open Sans throughout, including the film and controls. Equifax references [regular](https://d1io3yog0oux5.cloudfront.net/_0e46c2c839c25e1d9e374b2f1a70dc4c/equifax/files/theme/fonts/open-sans-v20-latin-regular.woff2), [semibold](https://d1io3yog0oux5.cloudfront.net/_0e46c2c839c25e1d9e374b2f1a70dc4c/equifax/files/theme/fonts/open-sans-v20-latin-600.woff2) and [bold](https://d1io3yog0oux5.cloudfront.net/_0e46c2c839c25e1d9e374b2f1a70dc4c/equifax/files/theme/fonts/open-sans-v20-latin-700.woff2). The local [variable Latin WOFF2](type.woff2) is from [Fontsource](https://cdn.jsdelivr.net/npm/@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2), with the [Google Fonts licence](https://raw.githubusercontent.com/google/fonts/main/ofl/opensans/OFL.txt) in [Open-Sans-OFL.txt](Open-Sans-OFL.txt). Arial and system sans serif are fallbacks.
- White on #981E32 gives 8.18 to 1 contrast. White on #333E48 gives 10.92 to 1. The pale blue film and metric text gives 7.58 to 1 on charcoal. I used the darker blue #005A7A for links, giving 7.02 to 1 on #F5F5F5. Muted text uses #505D67. The selected row uses a light tint #FBF1F3 so red findings retain 7.39 to 1. Words identify each state independently of colour.

## 90-day plan

[Equifax Careers, AI and Automation Engineer, J00179870](https://careers.equifax.com/en/jobs/j00179870/ai-and-automation-engineer/) identifies both locations and the team in the job header. The line numbers below count from 1 in the supplied `applications/2026-12-21/Equifax/job_description.txt` with blank lines retained. The header occupies lines 1–6. The [Workday application](https://equifax.wd5.myworkdayjobs.com/en-US/External/job/AUS-Sydney-Blue-Street/AI-and-Automation-Engineer_J00179870/apply) is on line 10. I chose the timing, order, first questionnaire and specific checks.

| Phase | Advertised duties | My proposal |
| --- | --- | --- |
| Days 1–30 | The Role, lines 18 and 23, What You’ll Do items 1, 2 and 5, lines 27–28 and 31, and What Experience You Need item 1, line 36. Work with the A/NZ CISO and Security Officers to understand repetitive processes and organise answers with subject experts. | Follow one questionnaire through sign-off. Start the library with frequent answers and link them to owners and sources. |
| Days 31–60 | The Role, line 18, What You’ll Do items 2, 3 and 5, lines 28–29 and 31, and What Could Set You Apart, lines 43–44. Use the central platform within governance rules and work with interstate peers. The advert mentions a sandbox and human review. | Match questions to approved wording. Test the handling of policy changes, missing evidence and overdue reviews before wider use. |
| Days 61–90 | The Role, lines 18 and 23, What You’ll Do items 1 and 3–5, lines 27 and 29–31, and What Experience You Need, lines 38–39. Support independent use by Security and extend proven work to other teams. | Run the review queue, correct mismatches with Security Officers and explore reuse with Privacy after Security has tried the workflow. |

[Equifax Australia](https://www.equifax.com.au/personal/) describes credit and identity services for individuals and directs business customers to separate services. [Equifax’s security overview](https://www.equifax.com/about-equifax/security/) describes public controls and collaboration between Security and Engineering. These pages provide context. The [response library](project/ABOUT.md) and film use fictional questions, policy versions, dates and teams. The annual and quarterly intervals belong only to the local access review case. They make no claim about Equifax’s own policies or customers.

## Candidate and film

The supplied candidate facts in `FRAMEWORK.md` document the Ops Inbox Agent audit log, the 28 held-out emails, immediate availability and contact details. The [portrait](nathaniel.jpg) matches the supplied `_assets/nathaniel_800.jpg` byte for byte. Its SHA-256 is `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The page and film use the original photograph in circular frames.

The requested short cut follows Jellyfish’s timing. The [film](equifax.mp4) opens for two seconds, runs eight two-second scenes and holds the contact card for four seconds. H.264 at 1920 × 1080 and 30 fps gives 660 frames with no audio or caption track. The player waits for a click. The [poster](poster.png) uses the opening composition and the [GIF](preview.gif) covers the first eight seconds.

## Review files

- [Desktop](screens_v5/equifax-1440.png) and [mobile](screens_v5/equifax-390.png) show the complete local page. The same directory includes the standalone project, owner review, updated queue and decoded opening frame.
- The [contact sheet](_pitch/review/contact-sheet.jpg) shows every scene. The [interval sheet](_pitch/review/equifax/sheet.jpg) shows frames extracted every three seconds. Both sets of full-size frames are under `_pitch/review/`.
- From this folder, `python3 -B _pitch/build.py` uses the shared pitch renderer in the adjacent careers workspace. The [verification script](_pitch/verify.py) runs the rules and browser checks, tests video playback and seeking, and regenerates the screenshots. See [project instructions](project/ABOUT.md).
