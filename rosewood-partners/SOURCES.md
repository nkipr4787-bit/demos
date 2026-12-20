# Rosewood Partners · Data Engineer | Retail and Hospitality

## Brand

The [Rosewood Partners homepage](https://rosewoodpartners.com.au/) uses this [official SVG](https://rosewoodpartners.com.au/wp-content/uploads/2024/08/Mobile-Logo-1.svg) in the header’s site logo widget, image 3298. [logo.svg](logo.svg) is the original file with the 350 × 100 viewBox and pink ROSEWOOD wordmark. Its SHA-256 is `1f5581528a302066a6553d5f27b92902dfcbada0b72f9492f758ed00e9530188`. I kept its proportions, transparency and dark background.

The [homepage stylesheet](https://rosewoodpartners.com.au/wp-content/litespeed/css/cd2ae9f81ce666c7c5361e585f8d339e.css?ver=da995) defines the global palette in .elementor-kit-8. The footer uses #152C2E and the buttons and logo use #FF43F2. Other site colours used here include #181818, #113B30, #DEFCF0, #00E58A and white. The heading widgets and primary typography use Poppins. Inter is the text and action face.

- [Poppins 400](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-400-normal.woff2), [600](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-600-normal.woff2) and [700](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-700-normal.woff2) come from Fontsource. The [local licence](Poppins-OFL.txt) is from [Google Fonts](https://raw.githubusercontent.com/google/fonts/main/ofl/poppins/OFL.txt).
- [Inter variable](https://cdn.jsdelivr.net/npm/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2) comes from Fontsource. The [local licence](Inter-OFL.txt) is from [Google Fonts](https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt).
- Both families are local Latin WOFF2 files. Poppins covers all headings, including secondary headings where the site also uses DM Sans. Inter covers body copy, controls and contact details. Arial and the system sans serif are fallbacks if a file cannot load.
- The wordmark on deep teal has a contrast ratio of 5.13 to 1. For button labels I used #101010 on pink for 6.65 to 1. I darkened pink links to #942084 on the pale mint #EEFAF6 for 7.02 to 1. Supporting text uses #486063 and positive results use #106749 on white. Check results also appear in words.

## 90-day plan

The [LinkedIn job ad](https://au.linkedin.com/jobs/view/data-engineer-retail-and-hospitality-at-rosewood-partners-4502086496) names Rosewood Partners and Greater Melbourne. Line numbers below count blank lines in the supplied `applications/2026-12-20/Rosewood_Partners/job_description.txt`. The introduction under John van Noorden, lines 25–29, describes the Australian retail and hospitality group and its sister brand. The timing, sequence and deliverables are my proposals.

- **Days 1–30** draw on “About the role”, lines 31–37, and “The team will rely on you to”, lines 39–46. The team supports Snowflake, reporting and a migration already underway. The ad names Fivetran and Talend. I propose following a till transaction with the team and delivering a store-level SQL reconciliation.
- **Days 31–60** draw on the same duties, lines 41–45, and “Ideally you have”, lines 51–54. The role includes Python and SQL pipelines, secure dimensional models, Power BI and DAX through Microsoft Fabric. Store joins, permission tests and the sales measure are concrete checks I would propose for the migration.
- **Days 61–90** draw on “About the role”, line 35, and the duties on lines 43–46. The migration to the core group platform is a first-year focus. I propose moving a single feed after comparing parallel loads. Automated alerts, impact updates to analysts and store managers, and recovery notes apply the advertised quality, monitoring, communication and documentation duties.

## Company and project context

[Rosewood’s services](https://rosewoodpartners.com.au/about-us/) include recruitment and project work in analytics and data governance. The [homepage](https://rosewoodpartners.com.au/) covers recruiting specialities and client perspectives, including from retail. The ad leaves the hiring group unnamed. No organisation from that material is identified with this vacancy.

The [pipeline monitor](project/ABOUT.md) uses neutral working records. The run times, connector assignments, invoice values and errors are illustrative design choices. Python and SQL build the local records. JavaScript recalculates the checks, DAX measure equivalents and CSV in the browser. The project has no credentials or live service connections.

## Candidate and film

[nathaniel.jpg](nathaniel.jpg) is an unchanged copy of the supplied `_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The pharmacy invoice check, immediate availability and contact details come from the candidate facts in the application framework. The figures in the opening scenes belong to Store POS run R01. The $860 duplicate and $860 missing trading day cancel at $12,480. Those amounts are independent of Nathaniel’s pharmacy experience.

The [film](rosewood-partners.mp4) follows the requested short format used on recent pages. The shared Playwright canvas and FFmpeg workflow renders a two-second opening, eight two-second scenes and a four-second contact card at 1920 × 1080, H.264, 30 fps, without sound or captions. The [poster](poster.png) uses the opening composition and the [preview](preview.gif) covers the first eight seconds. The player starts on request.
