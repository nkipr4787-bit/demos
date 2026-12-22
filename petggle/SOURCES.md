# Petggle · Full-Stack / Frontend Developer (Next.js + Strapi)

## Brand

I saved [Petggle’s header wordmark](https://petggle.com.au/breeds/dog) as [logo.svg](logo.svg). The original inline SVG uses a variable defined by the surrounding page. I resolved `var(--color-primary-base)` to its site value, #7C71F7, so the standalone file keeps the same colour. The path and 110 × 32 viewBox are unchanged. The file’s SHA-256 is `0936e99c362dcd5b3dca5973036aa0a924a97e73a7a7d9a4c1d582975e0e214d`.

The [site stylesheet](https://petggle.com.au/_next/static/chunks/390gkgfoi0qdx.css) supplies the following colours and fonts.

- I used #342F68 for headings, #414049 for body text, #54535E for secondary text and #7C71F7 for the mark and rules. The backgrounds are #FFFFFF, #FAF9FF and #F2F1FE, with #D6D3FD borders. The film also uses #EAF9FE and #FFF9EC.
- I used Petggle’s darker #5850AF for links on #F2F1FE at 5.91 to 1 contrast. The yellow #FFC644 buttons use #342F68 text at 7.65 to 1. The checklist uses #14491D and #BE0D00 with written results. Button hover uses a lighter yellow, #FFDB88.
- Petggle serves Fira Sans [SemiBold](https://petggle.com.au/_next/static/media/cc75fa3e14c3cd04-s.p.2a3w-b9irc_27.woff2) and [Bold](https://petggle.com.au/_next/static/media/6d205b44cc8ff5cb-s.p.231-3bqi2sys0.woff2) for headings and [Noto Sans](https://petggle.com.au/_next/static/media/dc6d2a64e9dbf3bc-s.p.3mjzw95c0-_52.woff2) for body text. The local WOFF2 files are the site’s Latin fonts. The code view uses system monospace. I included the [Fira Sans licence](Fira-Sans-OFL.txt) and [Noto Sans licence](Noto-Sans-OFL.txt) from Google Fonts’ [Fira Sans](https://raw.githubusercontent.com/google/fonts/main/ofl/firasans/OFL.txt) and [Noto Sans](https://raw.githubusercontent.com/google/fonts/main/ofl/notosans/OFL.txt) directories.

## 90-day plan

The [SEEK advert for Petggle](https://au.seek.com/job/96316691) is preserved in `applications/2026-12-22/Petggle/jd.txt`. Lines 2–7 give the role, Docklands location, full-time hours and $85,000 – $100,000 annual pay. About the role, lines 9–10, and About us, line 33, describe the Australian pet owner audience, breed library and headless CMS. These are advertised duties. I chose the sequence and proposed deliverables below.

- **Days 1–30** draw on What You Will Do, lines 12–14 and 16, and What we offer, lines 30–31. The developer builds mobile pages in Next.js, manages Strapi v5 content and works directly with the founder. I’d start with a phone walkthrough and share a single energy field between the profile and filter.
- **Days 31–60** draw on What You Will Do, lines 12–14, and What we’re looking for, lines 20–24. The role covers filters, quizzes, API permissions and testing. I’d preserve filters when a visitor goes back, let editors build care quizzes and check access to unpublished answers.
- **Days 61–90** draw on What You Will Do, lines 12 and 15–16, and What we’re looking for, lines 23–24. Petggle asks for technical SEO, structured data and accessible pages across browsers. I’d generate FAQ data from the profile, test keyboard use and mobile speed, then improve the publishing steps with the founder.

[Petggle’s account of how owners choose pets](https://petggle.com.au/about-us) informed the focus on everyday routines. The [dog directory](https://petggle.com.au/breeds/dog) and [cat directory](https://petggle.com.au/breeds/cat) show search and size filters. The film poses a navigation question about the six local records. It makes no finding about Petggle’s current Back behaviour.

## Breed records

I wrote the short care guides and questions using the following public profiles. The directory groups energy ratings 1–2 as low, 3 as moderate and 4–5 as high. Petggle’s pages supply the sizes and energy ratings. The grouping, local IDs, quizzes and [Strapi model](project/repo/strapi/src/) are my choices.

| Profile | Source rating | Care topic |
| --- | --- | --- |
| [Australian Kelpie](https://petggle.com.au/breeds/dog/australian-kelpie) | 5 | Search games and brushing a double coat |
| [Australian Shepherd](https://petggle.com.au/breeds/dog/australian-shepherd) | 5 | Training and seasonal shedding |
| [Bichon Frise](https://petggle.com.au/breeds/dog/bichon-frise) | 2 | Tangles and short games |
| [Bengal](https://petggle.com.au/breeds/cat/bengal) | 5 | Climbing and puzzle feeders |
| [British Shorthair](https://petggle.com.au/breeds/cat/british-shorthair) | 3 | Short play sessions and loose fur |
| [Burmese](https://petggle.com.au/breeds/cat/burmese) | 5 | Fetch and coat care |

## Photographs

The six local JPEGs are unmodified 500-pixel thumbnails from Wikimedia Commons. The layout crops the displayed area to fit each card. Photo credits and licence links are also available inside the directory.

| File and original | Photographer | Licence |
| --- | --- | --- |
| [kelpie.jpg](https://commons.wikimedia.org/wiki/File:Hilu_the_Australian_Kelpie_dog.jpg) | Pertti Kärppä | Public domain |
| [shepherd.jpg](https://commons.wikimedia.org/wiki/File:Australian_Shepherd_Blue_Merle.jpg) | Martin Voss | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [bichon.jpg](https://commons.wikimedia.org/wiki/File:Bichon_Fris%C3%A9_-_studdogbichon.jpg) | Heike Andres | [CC BY-SA 3.0 DE](https://creativecommons.org/licenses/by-sa/3.0/de/) |
| [bengal.jpg](https://commons.wikimedia.org/wiki/File:Paintedcats_Red_Star_standing.jpg) | Lightburst | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [shorthair.jpg](https://commons.wikimedia.org/wiki/File:Mystica_from_British_Empire_Cattery.jpg) | BritishEmpire | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [burmese.jpg](https://commons.wikimedia.org/wiki/File:British_burmese_-_Andel_Alois_at_Cat_show.JPG) | Heikkisiltala | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

## Candidate and film

[nathaniel.jpg](nathaniel.jpg) is the unchanged LinkedIn photo from the Cognition page. It matches the original `_assets/nathaniel_800.jpg` byte for byte, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`.

Nathaniel’s 22 December Petggle cover letter describes keeping filters while reading an email in Ops Inbox Agent. The local Next.js source in `projects/ops-inbox-agent/frontend/app/page.tsx` holds the inbox filters separately from the selected message. The letter also proposes reusing breed fields in Strapi. Contact details and availability come from the approved candidate facts.

The [film](petggle.mp4) has a two-second opening, eight two-second scenes and a four-second contact card. Its 660 H.264 frames play at 30 fps in 1920 × 1080 without sound or captions. The [poster](poster.png) uses the opening card and the [preview](preview.gif) covers the first eight seconds. The film starts on request.
