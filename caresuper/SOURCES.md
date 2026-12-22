# CareSuper · Digital Front End Developer

## Brand

I saved the [header artwork](https://edge.sitecorecloud.io/caresuperptb6ee-caresuperdf4b-prod9cf6-e173/media/project/caresuper/shared/images/caresuper-logo-desktop.svg) from the [CareSuper homepage](https://www.caresuper.com.au/) unchanged as [logo.svg](logo.svg). The original 202 × 46 viewBox sits on light mint throughout. Its SHA-256 is `c36e756f110889c28b1f79cb8143484d7c2fcb669133fe8049f3fbb7e39fbb80`.

CareSuper’s [main stylesheet](https://www.caresuper.com.au/_next/static/chunks/0viqkrz6a02ci.css) supplies the brand colours and type families. The header uses inky blue #000F69 on #CAFFEB at 14.95 to 1. Mid blue #294FED with white gives 6.11 to 1. Links on #EAFFF7 use #092DCE at 8.84 to 1. I reserved mid green #00DE00 for lines and radiant green #00FF08 for illustrations and the closing button, where inky blue text gives 12.03 to 1. The film also uses sky blue #00F5F0 and fresh mint #A6FFDE. Body and secondary text use #303030 and #4E4E4E. The builder pairs written results with darker green #085F18 and red #B3042E on white.

The heading and body stacks specify Filson Pro followed by Inter. I used CareSuper’s open fallback, Inter, in place of proprietary Filson Pro. The [font stylesheet](https://www.caresuper.com.au/_next/static/chunks/3byq0l0dc2lmo.css) lists the [variable Latin font](https://www.caresuper.com.au/_next/static/media/83afe278b6a6bb3c-s.p.27fa3ydrbgk29.woff2) saved as [type.woff2](type.woff2). The [SIL Open Font Licence](https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt) is included in [Inter-OFL.txt](Inter-OFL.txt). Arial and system sans serif are fallbacks.

## 90-day plan

The [SEEK advert](https://au.seek.com/job/96391406) is preserved in `applications/2026-12-22/CareSuper/jd.txt`. Line numbers are one-based. Lines 2–8 identify the hybrid Melbourne role, the 12-month contract and the member channels. The ad describes the duties. I propose the timetable, the contribution component and the measures below.

- **Days 1–30** draw on About the role and Key responsibilities, lines 8–12, plus What we’re looking for, lines 18–21. The job covers UX collaboration, digital integrations and testing. I’d trace a response through the interface and write a test for a failed request that displays as zero.
- **Days 31–60** draw on Key responsibilities, lines 9–13, and What we’re looking for, lines 17–18 and 21. The team develops reusable Sitecore components and improves performance and accessibility. I’d test a contribution summary on mobile, check error announcements and try recovery using a keyboard.
- **Days 61–90** draw on About the role, line 8, and Key responsibilities, lines 10 and 13–14. The role includes experimentation and A/B testing. I’d compare how often each label leads to a successful history view and review the results with Product.

CareSuper describes [tracking employer and personal contributions](https://www.caresuper.com.au/members/advice-and-resources/managing-your-super-online) and [looking up a transaction summary](https://www.caresuper.com.au/members/advice-and-resources/news/take-control-of-your-super-with-member-online). Its [statements and contributions guide](https://www.caresuper.com.au/members/advice-and-resources/managing-your-super-online/accessing-your-super-statements-and-contributions-online) covers checking history and asking an employer about missing payments. The [builder](project/ABOUT.md) uses local records and deliberately selectable loading states. The error scenario is a test case. It makes no claim about how CareSuper’s systems handle a failed request.

## Candidate and film

[nathaniel.jpg](nathaniel.jpg) is the unchanged LinkedIn portrait from `_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The 22 December CareSuper cover letter describes Nathaniel’s test for zero amounts. The assertions appear in `projects/ops-inbox-agent/frontend/tests/workspace.test.tsx`, lines 61–65. His availability and contact details come from the framework.

The [silent film](caresuper.mp4) uses the requested 22 seconds. The opening and eight scenes each last two seconds, followed by a four-second contact card. The video has 660 H.264 frames at 1920 × 1080 and 30 fps, with no audio or caption track. The [poster](poster.png) shows the opening. The [preview](preview.gif) covers the first eight seconds. The page starts playback only on request.
