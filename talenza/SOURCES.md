# Talenza · Application Developer

## Brand

[logo.svg](logo.svg) is the first inline SVG in the home link of the [Talenza homepage](https://talenza.com.au/). I copied the closed navigation artwork verbatim, including the 410.15 × 100.46 viewBox. The blue symbol and white lettering sit on navy throughout the page and film. Its SHA-256 is `d7d6dc54c237641541f7da528b437eb63c8d797cce52ea5e92ab69220448bb76`.

The [site stylesheet](https://talenza.com.au/assets/static/css/app.css) defines #0E1938 navy, #27AAE1 blue and #FFFFFF white. Navy on blue gives 6.52 to 1 contrast for the booking and project buttons. I used a pale blue #EFF6FA surface with darker #075E89 links for 6.47 to 1. Body text uses #243655 and supporting text uses #465974. The monitor pairs written outcomes with #126147 for passes and #9B391C for issues.

Talenza sets League Spartan as its default family. These are the original TrueType files from the same stylesheet, in [400](https://talenza.com.au/assets/static/09958bb07a94a6a4f1bb.ttf), [500](https://talenza.com.au/assets/static/a8c3b9360d69edbcf13e.ttf), [600](https://talenza.com.au/assets/static/eb71c3a8fa3a8659a3f7.ttf) and [700](https://talenza.com.au/assets/static/c311dbd01e80ebe50942.ttf) weights. The [SIL Open Font Licence](https://raw.githubusercontent.com/google/fonts/main/ofl/leaguespartan/OFL.txt) is included in [League-Spartan-OFL.txt](League-Spartan-OFL.txt). Arial and the system sans serif are fallbacks. API output uses the system monospace font.

## 90-day plan

The [SEEK advert](https://au.seek.com/job/96575909) is saved in `applications/2026-12-22/Talenza/jd.txt`. Lines 2–10 give the Application Developer title, full stack federal government contract, Melbourne VIC location, remote work within Australia and $800 to $850 daily rate. The URL comes from line 6 of `codex_task.txt` in the same application folder.

Talenza’s [government recruitment](https://talenza.com.au/about-us/what-we-do/government/) and [software engineering](https://talenza.com.au/about-us/what-we-do/software-engineering/) pages describe its role placing contractors and recruiting for integration development. The client is unnamed. The schedule, chosen lookup and technical decisions below are my proposals.

| Phase | Advert section and lines | Proposed work |
| --- | --- | --- |
| Days 1–30 | Role description, lines 10–11, and What you’ll be doing, lines 12–17, cover web applications, enterprise integrations and testing. | Follow a form to the data platform, check the staff experience and write a test separating a timeout from an empty response. |
| Days 31–60 | What you’ll be doing, lines 13–17, covers responsive screens, APIs, back-end services and code review. What we’re looking for, lines 19–22, lists React among the front-end options. | Return HTTP 504, preserve form values on retry and review the mobile behaviour with another developer. |
| Days 61–90 | What you’ll be doing, line 17, and What we’re looking for, lines 23–24, cover CI/CD, DevOps and secure development. | Check access and duplicate submissions before release. Investigate failures with an audit log that excludes file numbers. |

The timeout and retry scenario comes from the second body paragraph of `Nathaniel_Gaitho_Cover_Letter_Talenza.txt`. The [monitor](project/ABOUT.md) uses local records and release checks. The file numbers, access rules, API routes and build history belong only to this project.

## Candidate and film

The portrait [nathaniel.jpg](nathaniel.jpg) matches the existing Kaluza portrait and the original `_assets/nathaniel_800.jpg` byte for byte. Its SHA-256 is `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The approved facts in `FRAMEWORK.md` cover Nathaniel’s document checker for mortgage brokers, availability and contact details. The cover letter describes how the checker identifies missing paperwork.

The [film](talenza.mp4) follows the requested short timing with a two-second opening, eight two-second scenes and a four-second contact card. It has 660 H.264 frames at 1920 × 1080 and 30 fps, without audio or captions. The [poster](poster.png) shows the opening. The [preview](preview.gif) covers eight seconds. Playback starts on request.

## Local checks

The [scene sheet](_pitch/review/contact-sheet.jpg) covers every scene. The [interval sheet](_pitch/review/talenza/sheet.jpg) covers the decoded film every three seconds. The [desktop](screens_v5/talenza-1440.png) and [mobile](screens_v5/talenza-390.png) captures sit alongside the decoded opening, standalone monitor, timeout, successful release and blocked release.

From this folder, `python3 -B _pitch/build.py` uses the shared film renderer. Run `python3 -B _pitch/verify.py` to check the assets, run the Node.js tests and exercise playback and both monitor layouts in Chrome.
