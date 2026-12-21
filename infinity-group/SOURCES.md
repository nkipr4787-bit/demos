# Infinity Group Australia · Full Stack Developer (Technology Projects) · Cremorne VIC

## Brand

The [Infinity Group Australia homepage](https://infinity.com.au/) uses this [white wordmark](https://infinity.com.au/_app/immutable/assets/infinityWhiteLogo.CGknPPgu.svg) in the navigation and footer. [logo.svg](logo.svg) is the original 221 × 50 SVG on black, with SHA-256 `c7e031b09ff55badf1a2785efeee0414507b94091dcbcade951a87bc3a4de998`. [icon.svg](icon.svg) is the site’s own [favicon](https://infinity.com.au/favicon.svg).

The [site stylesheet](https://infinity.com.au/_app/immutable/assets/0.PUEko3a8.css) sets a black #000000 body, white #FFFFFF copy, a #17171A footer gradient and #0B99D5 action borders. The main heading uses blue-400, specified as oklch(70.7% 0.165 254.624). The page and film use its sRGB equivalent #60A5FA. Black on this blue gives 8.26 to 1 contrast. Blue on #17171A gives 7.04 to 1. For links I darkened blue to #005F98, giving 6.31 to 1 on the #F2F7FC section background. Text statuses use #9D3043 and #00644D, both above 6 to 1 on the selected row #E1F0FF.

Infinity loads [League Spartan and Poppins](https://fonts.googleapis.com/css2?family=League+Spartan:wght@400;500;600;700&family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap). Both are served locally with Arial and system sans serif fallbacks.

- [League Spartan variable Latin](https://cdn.jsdelivr.net/npm/@fontsource-variable/league-spartan/files/league-spartan-latin-wght-normal.woff2) for headings and film titles. [Licence](League-Spartan-OFL.txt) from [Google Fonts](https://raw.githubusercontent.com/google/fonts/main/ofl/leaguespartan/OFL.txt).
- Poppins Latin [regular](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-400-normal.woff2), [medium](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-500-normal.woff2) and [semibold](https://cdn.jsdelivr.net/npm/@fontsource/poppins/files/poppins-latin-600-normal.woff2) for body copy, film and controls. [Licence](Poppins-OFL.txt) from [Google Fonts](https://raw.githubusercontent.com/google/fonts/main/ofl/poppins/OFL.txt).

## 90-day plan

The [Full Stack Developer posting](https://ats.rippling.com/infinity-group-coaching/jobs/c2949156-59b0-48ed-98d7-b10bca0ba880) was checked on 21 December 2026 using [Rippling’s public job record](https://api.rippling.com/platform/api/ats/v1/board/infinity-group-coaching/jobs/c2949156-59b0-48ed-98d7-b10bca0ba880). For reproducible line numbers, take the HTML from the JSON field `description.company`, parse it with BeautifulSoup’s html.parser and number the non-empty text fragments in `stripped_strings` starting at 1. Lines 1–8 identify Technology Projects, the Cremorne option and the onsite contract. Lines 13–14 give the CTO reporting line and internal development remit.

- **Days 1–30** draw on What You’ll Be Doing, lines 19–24 and 31–32, and What You’ll Bring, lines 40 and 48. The role covers internal web apps, Zoho integrations and feedback from staff. I propose tracing one document with a broker and showing the CTO a SvelteKit comparison screen.
- **Days 31–60** draw on What You’ll Be Doing, lines 21–28, and What You’ll Bring, lines 39–41 and 50–51. The ad names REST APIs, Node.js, Zoho, automation and progressive web apps. The offline queue, document status field and reminder rules are proposed work.
- **Days 61–90** draw on What You’ll Be Doing, lines 27–32, and What You’ll Bring, lines 38 and 43–45. The job covers databases, testing, troubleshooting and ownership. I propose testing duplicate submissions and conflicting changes, then tracking failures in MongoDB.

Infinity describes its [mortgage brokers and work with Australian families](https://infinity.com.au/) and [debt reduction and wealth services](https://infinity.com.au/whatwedo). The timing, broker workflow and record mismatch are proposals. They do not describe a known incident or disclose Infinity’s internal processes. The job posting names Zoho. The application brief specifies Zoho CRM.

## Working project

The [document sync](project/ABOUT.md) uses local records with invented numeric identifiers. It builds conditional update requests using the [Zoho CRM v8 Update Records documentation](https://www.zoho.com/crm/developer/docs/api/v8/update-records.html), specifically the single-record PUT endpoint, Deals module, field API names and If-Unmodified-Since header. The field Document_Status is a proposed custom field. No Zoho account, client files, email service or credentials are used.

## Nathaniel and film

[nathaniel.jpg](nathaniel.jpg) matches the supplied LinkedIn portrait nathaniel_800.jpg byte for byte, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. Contact details and immediate availability follow Nathaniel’s supplied facts. [Ops Inbox Agent](https://github.com/nkipr4787-bit/ops-inbox-agent) documents the email review workflow. Nathaniel’s developer résumé and Infinity Group cover letter describe MortgageMate’s document checks and broker approval step, and Revenue Recover’s Gmail and Stripe integration.

The [film](infinity-group.mp4) follows the requested short cut with a two-second opening, eight two-second scenes and a four-second contact card. Canvas and FFmpeg produced 660 H.264 frames at 1920 × 1080 and 30 fps, with no audio or caption tracks. [poster.png](poster.png) uses the opening layout. [preview.gif](preview.gif) covers eight seconds. Playback requires a user action.
