# FinXL · Analyst Programmer / Software Developer

## Brand

- [logo.png](logo.png) is the header logo from the [FinXL homepage](https://www.finxl.com.au/). The header rule `#finxl_header #logo a` loads it as a CSS background from `https://image-assets.aus-2.volcanic.cloud/api/v1/assets/images/c62ecda51b1a7dc2037b19cb1a2ca864?t=1742872594`. It is a 450 × 250 transparent PNG showing “FINXL by randstad digital”, saved unchanged. The SHA-256 digest is `827a384dd67890a9873a612d8828ebe91ae1afea148a130b555dfef32c51c3c1`.
- The logo uses navy, about #0E2340, and green, about #14A363. The site CSS uses navy #0C2340 and green #00A161, which I used for the palette. Green #00A161 gives 3.35 to 1 contrast with white, so links and body accents use a darker green #006B40 (6.61 to 1 on white). The booking button is navy with white text. The closing button uses navy text on #00A161 (4.71 to 1).
- [FinXL’s font request](https://fonts.aus-2.volcanic.cloud/css2?family=Open+Sans:wght@400;600;700&family=Roboto:wght@700&display=swap) loads Open Sans and Roboto. I used Roboto Bold for headings and Open Sans Regular, Semibold and Bold for body text, controls and the film. Both are under the SIL Open Font License, with the [Open Sans](OpenSans-OFL.txt) and [Roboto](Roboto-OFL.txt) notices included.

## 90-day plan

[Job ad](https://www.finxl.com.au/job/analyst-programmer-slash-software-developer-691557) · saved as `applications/2026-12-19/_ads/FinXL.txt` on 19 December 2026. The saved text is one block, so the line numbers below refer to it wrapped at 160 characters.

- Days 1–30 draw on Responsibilities, wrapped lines 14 and 16: standups, card kick-offs, walkthroughs, showcases and completing stories from the prioritised Jira backlog.
- Days 31–60 draw on wrapped lines 13–16: unit tests against acceptance criteria, JUnit, keeping the Jenkins build green, reacting quickly to build failures and documenting design decisions.
- Days 61–90 draw on wrapped lines 14 and 16: liaising with the business and testers on technical design decisions, documentation and showcases.

The refund limits, the choice of boundary tests and the order of these steps are my proposals.

## Product and evidence

- [Refund approval check](project/ABOUT.md) applies rules to amounts typed into the page. The $200 approval rule comes from my FinXL cover letter of 19 December 2026, which says a $200 refund needs a person’s approval and describes tests at $200 and $200.01. The $500 senior review limit is a second boundary I added for this page. It is not a FinXL rule, and the page does not describe any FinXL system.
- The film uses the same $200 and $200.01 detail from the cover letter. The portrait is the unchanged `demos/_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`.
- The film runs 22 seconds at 1920 × 1080, 30 fps, with no audio: a 2-second opening, eight 2-second scenes and a 4-second close, matching the PaperCut and Kasada films.
