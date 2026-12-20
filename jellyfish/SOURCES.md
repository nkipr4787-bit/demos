# Jellyfish · Martech Engineer · Melbourne VIC

## Brand

The [official homepage](https://www.jellyfish.com/) serves the [gold PNG wordmark](https://images.prismic.io/jellyfish-website/Z9v1iziBA97Gis8u_JELLYFISHLOGO.png?auto=format,compress) in both header images with the class `nav__logo`. [logo.png](logo.png) is that transparent 264 × 65 file unchanged, SHA-256 `4d87652458e6c33b74418471d9abd39d7370a7c41d79d5bf02eb122db13508a7`. It sits on black at its original aspect ratio.

The [homepage stylesheet](https://www.jellyfish.com/) is inline in the server-rendered head, in the style element whose `data-vue-ssr-id` starts with `28833b3d:0`. The hero heading and actions use gold #F8B133. Other styles include black #000000, white #FFFFFF, off-white #F6F5F7, charcoal #27272A, purple #523FF6, pink #CC0074 and teal #03837B.

The site uses [Big Shoulders Display](https://www.jellyfish.com/_nuxt/fonts/BigShouldersDisplay-Bold.1a12e8e.ttf) for the hero and [DM Sans](https://www.jellyfish.com/_nuxt/fonts/DMSans-Regular.1c92d9b.woff) for general text, headings and controls. This page serves the same open families locally, with variable weights and Latin coverage.

- [Big Shoulders Display WOFF2](https://cdn.jsdelivr.net/npm/@fontsource-variable/big-shoulders-display/files/big-shoulders-display-latin-wght-normal.woff2) from Fontsource, with the [Google Fonts licence](https://raw.githubusercontent.com/google/fonts/main/ofl/bigshouldersdisplay/OFL.txt) in [Big-Shoulders-Display-OFL.txt](Big-Shoulders-Display-OFL.txt).
- [DM Sans WOFF2](https://cdn.jsdelivr.net/npm/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2) from Fontsource, with the [Google Fonts licence](https://raw.githubusercontent.com/google/fonts/main/ofl/dmsans/OFL.txt) in [DM-Sans-OFL.txt](DM-Sans-OFL.txt).
- Black and gold give a contrast ratio of 11.33 to 1. The #101010 action labels on gold reach 10.26 to 1. On light backgrounds the links use purple, with 5.68 to 1 on off-white. The selected row uses pale gold #FFF3DE. I darkened pink to #A20A54 and teal to #006952 for findings, giving 7.06 and 6.09 to 1 on that row. Findings also have text descriptions. The film uses #191919 behind white and gold type. Arial and system sans serif are fallbacks.

## 90-day plan

The [Jellyfish Melbourne posting on LinkedIn](https://au.linkedin.com/jobs/view/martech-engineer-at-jellyfish-4462129229) identifies the position and location on lines 42–45. Line numbers refer to the public text view on 21 December 2026, starting at line 0. Section names and list positions below locate the same duties if the surrounding sign-in text changes. The role description sets the duties. The timing, order, first deliverable and specific tests are Nathaniel’s proposals.

- **Days 1–30** use Job Description lines 80–84, Responsibilities items 2–4 on lines 87–89, and Technical Environment lines 95–98. The role works with analytics and engineering on client GTM and GA4 implementations, consent and measurement faults. I propose starting with one purchase path and delivering a BigQuery SQL check.
- **Days 31–60** use Responsibilities items 2, 4, 5 and 7 on lines 87, 89–90 and 92 and Qualifications, Essential lines 101–106. The role includes diagnosing repeated transactions, validating tracking and explaining incidents. Comparing two advertising IDs, correcting the mapping and testing a fresh order are proposed steps.
- **Days 61–90** use Responsibilities items 1, 6 and 9 on lines 86, 91 and 94 and Technical Environment lines 96–98. The advert lists monitoring, backfills, automation and runbooks. Python, Cloud Scheduler, Cloud Run and BigQuery are named tools. The scheduled check and recovery exercise are proposals.

## Measurement work

[Jellyfish Australia](https://info.jellyfish.com/en-au/local-page/australia) describes local measurement and Google Cloud work. The [Australian retail case study](https://info.jellyfish.com/hubfs/JFAU%20-%20Server%20Side%20Tracking.pdf?hsLang=en-au) describes routing checkout events through server-side GTM into GA4 properties. Jellyfish also describes [server-side tagging and conversion APIs](https://www.jellyfish.com/en-us/news/what-is-server-side-tagging/) and [a web purchase event reaching server-side GTM on Cloud Run](https://www.jellyfish.com/en-us/blog/our-solution-for-the-future-of-value-based-bidding/).

The [monitor](project/ABOUT.md) uses invented order records in one property, with no customer identities, account access or live feeds. Its ID pairing rule, consent choices, outbound requests and BigQuery audit table are local design choices. An ID mismatch indicates a risk of double counting. GA4 request counts do not establish reported sales.

## Candidate and film

[nathaniel.jpg](nathaniel.jpg) is byte-for-byte identical to the supplied `_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The pharmacy invoice discrepancy, supplier check, availability and contact details come from the candidate facts in the application framework. Order 1048 and both of its event IDs belong to the monitor.

The [film](jellyfish.mp4) uses the short cut requested for this application, following the Rosewood Partners format. A two-second opening and eight two-second scenes lead into a four-second contact card. The shared Playwright canvas and FFmpeg renderer produced 660 frames at 1920 × 1080, H.264 at 30 fps, with no sound or caption tracks. The [poster](poster.png) is the opening composition. The [preview](preview.gif) covers eight seconds. Playback starts on request.
