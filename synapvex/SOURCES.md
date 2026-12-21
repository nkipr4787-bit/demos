# SynapVex · Software Developer · Melbourne VIC

## Brand

On 21 December 2026 I checked the rendered [Australian home page](https://synapvex.com.au/), [software services](https://synapvex.com.au/services/software) and [SynapVex Learn](https://synapvex.com.au/products/learn). Each header loaded the same [corporate PNG](https://synapvex.com.au/synapvex-logo.png). The [navigation component](https://synapvex.com.au/assets/PublicFooter-DGMSNaBD.js) selects the corporate variant at 44px high. The [logo component](https://synapvex.com.au/assets/MaximusLogo-CC8FWJei.js) supplies its URL.

- [logo.png](logo.png) preserves the complete transparent 1440 × 364 artwork on a light background, including the small line of text in the original. Its SHA-256 is `cb2a88d44d9d37f67dd4d4c33165688bb791f0527676826ea2a14ae9c675a719`. The opening and closing frames draw that same file at its original proportions.
- [favicon.svg](favicon.svg) is the [official icon](https://synapvex.com.au/favicon.svg) from line 5 of the home page HTML. No substitute mark was needed.
- The [site stylesheet](https://synapvex.com.au/assets/index-DgDPN034.css), linked on line 24, uses Inter in `.sx` and Inter Tight at weight 600 for headings inside that container. The [home page component](https://synapvex.com.au/assets/Home-BC2Hfv6d.js) uses navy #0D1640 with blue #2563EB and indigo #4F46E5 in the headline. The `.sx-btn-primary` gradient ends in violet #7C3AED. The site also uses slate #334155 and #475569, pale #F7F9FF and white. The film and progress bar use sky #7DD3FC from the site icon.
- The home page loads [Google Fonts](https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Inter+Tight:wght@400;500;600&display=swap) on line 18. I used local variable Latin files from Fontsource for [Inter 5.3.2](https://cdn.jsdelivr.net/npm/@fontsource-variable/inter@5.3.2/files/inter-latin-wght-normal.woff2) and [Inter Tight 5.3.1](https://cdn.jsdelivr.net/npm/@fontsource-variable/inter-tight@5.3.1/files/inter-tight-latin-wght-normal.woff2). Both have SIL Open Font Licences, included for [Inter](Inter-OFL.txt) and [Inter Tight](Inter-Tight-OFL.txt). Arial is the fallback. JSON uses the system monospace face.
- White has contrast ratios of 5.17 to 1 and 5.70 to 1 at the two ends of the button gradient. I darkened text links to #1D4ED8 on #F4F6FE for 6.21 to 1. On the highlighted #EDF4FF row, #03664F and #A61B51 give 6.29 and 6.55 to 1. Text also identifies every outcome.

## 90-day plan

The [Indeed listing](https://au.indeed.com/viewjob?jk=1961232a68032e39) identifies the Software Developer position with Maximus Group Pty Ltd trading as SynapVex in Melbourne on lines 24–28 and 44–49. Line numbers use the public text view starting at zero on 21 December 2026. “About the Position” on lines 56–59 covers requirements, development, testing, implementation and support. The duties below refer to “Key Duties and Responsibilities” on lines 61–79. I chose the Learn feature, checks and timing as a proposal. The listing leaves the product assignment and technology choices open.

- **Days 1–30** draw on duties 1, 2, 5 and 9, lines 64–65, 68 and 72. I’d confirm the rules with staff, trace the purchase record and turn the two boundaries into acceptance tests.
- **Days 31–60** draw on duties 3–8 and 10, lines 66–71 and 73, covering application design, APIs, databases, quality assurance and fault handling. I propose a form and an API that writes each decision to an audit log. Automated tests would cover expired requests and missing records.
- **Days 61–90** draw on duties 7, 9, 11, 13, 15 and 16, lines 70, 72, 74, 76 and 78–79. I’d release the change with the team, check results and support it with regression tests and recovery notes.

## Product and rules

[Software & Digital Solutions](https://synapvex.com.au/services/software) describes the team building Learn and integrating applications for businesses and education providers. The overview and engagement sections cover written requirements, staged delivery, testing and ongoing support. [Learn](https://synapvex.com.au/products/learn) describes payments, lesson progress and certificates for teachers and students.

The [refund policy](https://synapvex.com.au/refund-policy), “Course Purchases”, updated 8 July 2026, gives a 30-day window for paid course requests. Progress **above** 80% or an issued certificate rules out the standard refund. I checked the rendered text and the [published policy component](https://synapvex.com.au/assets/RefundPolicy-DFmKvxfV.js). I’ve treated day 30 as inclusive and used whole elapsed days. The [workbench](project/ABOUT.md) covers these conditions only. It uses four invented purchase records, a local API handler and an in-memory SQLite database. The IDs, service routes and data model are my own. The tool has no connection to customer or payment systems.

## Candidate and film

The application folder for SynapVex dated 21 December 2026 contains the Software Developer cover letter and résumé. Lines 11–17 of the letter and the résumé’s Projects and Experience sections support the full-stack work, SQL log and availability. The one-cent comparison belongs to Nathaniel’s Ops Inbox Agent. The local project file `backend/tests/test_intelligence.py`, lines 169–176, tests team approval at $200 and senior review at $200.01. Those amounts have no role in the Learn check.

[nathaniel.jpg](nathaniel.jpg) is byte-identical to the supplied LinkedIn photo at `_assets/nathaniel_800.jpg`. Its SHA-256 is `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The name, email, phone, availability and [GitHub account](https://github.com/nkipr4787-bit) follow the application framework.

The requested [22-second film](synapvex.mp4) follows the short Jellyfish cut. A two-second opening and eight two-second scenes lead into a four-second contact card. The video is 1920 × 1080 H.264 at 30 fps, with 660 frames and no audio or caption tracks. The [poster](poster.png) is the opening composition. The [GIF](preview.gif) covers the first eight seconds at 800 × 450. The page waits for the visitor to start playback.

## Review

The review files stay inside this company directory. See the [1440px page](screens_v5/synapvex-1440.png), [390px page](screens_v5/synapvex-390.png), [opening frame](screens_v5/synapvex-film.png), [three-second intervals](_pitch/review/synapvex/sheet.jpg) and [all ten scenes](_pitch/review/synapvex/contact-sheet.jpg). The [renderer](_pitch/build.py) and [browser checks](_pitch/verify.py) use the local Playwright and FFmpeg setup.
