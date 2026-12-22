# Coles · Software Engineer - Hawthorn East

## Brand

The [Coles Group homepage](https://www.colesgroup.com.au/home/) lists Coles Supermarkets under Our businesses. I saved its [original PNG](https://www.colesgroup.com.au/FormBuilder/_Resource/_module/ir5sKeTxxEOndzdh00hWJw/images/coles.png) as [logo.png](logo.png). The file is 367 × 120 pixels, SHA-256 `5e14b603ec6e37c602984b25f863591ddfa07d64bc694feee71000685bbcf7f8`. The page and film fit the wordmark by excluding transparent margins, keeping its proportions on a light background.

The [Coles Group stylesheet](https://www.colesgroup.com.au/_Resource/_module/v6PMiFHZD0iyuiJBpFJoKQ/styles_min_55.css) specifies #E01A22 red for the main heading, #000000 for text, #FFFFFF for the page, #F0F0F0 and #F7F7F7 for light backgrounds, and #1C1C1C for the footer. The red also matches the PNG. White on red gives 4.84 to 1 contrast. Small red links use #C3121B for at least 5.7 to 1 on white and #F7F7F7. Secondary text uses #4C4C4C. Validation pairs text with #116348 for a pass and #AD121A for an issue. The film uses #FFBABC for emphasis on charcoal.

- The site's [Source Sans Pro](https://fonts.googleapis.com/css?family=Source+Sans+Pro:400,600) supplies body text and controls. The local [regular](https://fonts.gstatic.com/s/sourcesanspro/v24/6xK3dSBYKcSV-LCoeQqfX1RYOo3qOK7g.ttf) and [semibold](https://fonts.gstatic.com/s/sourcesanspro/v24/6xKydSBYKcSV-LCoeQqfX1RYOo3i54rwlxdr.ttf) files and [licence](SourceSansPro-OFL.txt) match the PaperCut page.
- Coles Group uses [ITC Avant Garde Gothic Pro](https://use.typekit.net/oov2lhk.css) for headings. The page prefers an installed copy. I used Poppins as the open geometric alternative to this proprietary face, including in the film. [Medium](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-500-normal.woff2), [semibold](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-600-normal.woff2) and the [licence](Poppins-OFL.txt) match the Infinity Group page.

## 90-day plan

The [SEEK advert](https://au.seek.com/job/96506118) is saved in `applications/2026-12-22/Coles/jd.txt`. Lines 2–7 identify the full-time hybrid role in Hawthorn East, Melbourne. About the team and Primary Objective, lines 10–13, place it in Technology and cover React applications for Coles 360 audience activation and measurement. The timetable and deliverables below are my proposals.

- **Days 1–30** draw on Work Experience, lines 16–19, and Audience & Measurement Product Enablement, lines 29–32. The role covers TypeScript, API integration, testing and collaboration with Analytics. I’d agree on the reach calculation and write a test for zero matches.
- **Days 31–60** draw on Work Experience, lines 19–21, Software Engineering Delivery & Continuous Improvement, lines 25–28, and Audience & Measurement Product Enablement, lines 30–34. The ad calls for reusable components, failure handling, CI/CD and accessible workflows. I’d separate loading, empty and failed counts and test out-of-order responses.
- **Days 61–90** draw on Software Quality, Reliability & Production Ownership, lines 35–40. The engineer verifies releases, investigates incidents, maintains automated checks and documents support procedures. I’d reconcile a published count with the preview, investigate discrepancies and document rollback.

Coles 360 describes using [location and purchase patterns](https://www.coles.com.au/coles360/our-audiences) to plan audiences, [media channels](https://www.coles.com.au/coles360/our-network) for reaching shoppers and [reporting across campaign placements](https://www.coles.com.au/coles360/news-and-insights/coles360-launches-snapchat-promoted-places). I chose the working records, time periods, eligibility rules and group sizes in the [audience builder](project/ABOUT.md). They serve this exercise only. All calculations run in the browser without customer data or a connection to Coles.

## Candidate and film

I reused the [LinkedIn photo](nathaniel.jpg) from the Kaluza page. It matches the original `_assets/nathaniel_800.jpg` byte for byte, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The framework supplies the contact details and immediate availability. The 22 December Coles cover letter connects a zero amount to a pending audience count. The test in `projects/ops-inbox-agent/frontend/tests/workspace.test.tsx`, lines 61–65, checks that a zero amount remains visible when empty fields are omitted.

The [silent film](coles.mp4) runs for 22 seconds. A two-second opening and eight two-second scenes lead to a four-second contact card. It contains 660 H.264 frames at 1920 × 1080 and 30 fps. The [poster](poster.png) uses the opening and the [preview](preview.gif) covers eight seconds. The film plays on request.
