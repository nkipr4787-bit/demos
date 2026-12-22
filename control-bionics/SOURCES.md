# Control Bionics · Software Engineer – Medical Device Applications

## Brand

I saved the [official header artwork](https://controlbionics.com/wp-content/uploads/2026/12/Control-Bionics-Logo_rev.png) from the [Control Bionics homepage](https://controlbionics.com/) as [logo.png](logo.png). The 2363 × 717 transparent PNG is unchanged. Its reversed lettering sits on charcoal in the header, poster and film. SHA-256 is `c28a44015eea9525b9eb812297b79d769948cc85460810effa61ad6ef2816a05`.

The [homepage’s inline styles](https://controlbionics.com/) include `et-divi-customizer-global-cached-inline-styles`, the `.cb-btn` rules and `et-builder-module-design-tb-6-tb-15896-16-cached-inline-styles`. They specify Space Grotesk for headings and action text, Inter for body copy, #6ECFF6 blue, #F7941D orange, #212121 charcoal, #FFFFFF white and #000000 black. The [font stylesheet](https://controlbionics.com/wp-content/litespeed/css/9ccec65cb0b59a01c423bf9fc0dd4523.css?ver=d66ff) lists the families. I used local variable Latin files for both, with Arial and system sans serif fallbacks.

- [Space Grotesk](https://cdn.jsdelivr.net/npm/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2) is in [type.woff2](type.woff2) with its [SIL Open Font Licence](Space-Grotesk-OFL.txt).
- [Inter](https://cdn.jsdelivr.net/npm/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2) is in [inter.woff2](inter.woff2) with its [SIL Open Font Licence](Inter-OFL.txt).

Black on blue gives 11.92 to 1 contrast. Blue and orange on charcoal give 9.14 and 7.06 to 1 respectively. For light surfaces I used #EFF9FD, darkened the link and trace blue to #006486 and the warning orange to #934700, and added #146447 for passing checks. Each of those foregrounds exceeds 6 to 1 on the pale blue. Written outcomes accompany the colours.

## 90-day plan

The [SEEK advert for Software Engineer – Medical Device Applications](https://au.seek.com/job/96373203) is preserved in `applications/2026-12-22/Control_Bionics/jd.txt`. Lines 3–8 identify the full-time hybrid role in Cremorne, Melbourne VIC, at $105,000 to $125,000 per year. About Control Bionics, lines 10–11, describes the wearable sEMG products. The timing, dropout scenario and deliverables below are my proposals.

- **Days 1–30** draw on The Role, lines 13–15, and What You’ll Do, lines 21–25. The team uses Flutter and Dart and investigates issues across the app, BLE connection and firmware. I’d compare logs and write a Dart test for a packet replay.
- **Days 31–60** draw on The Role, lines 13–15, and What You’ll Do, lines 21–24. The role covers cross-platform sensor integration, signal processing and visualisation. I’d show connection changes, reject old packets and check the next selection on iOS and Windows.
- **Days 61–90** draw on The Role, line 15, and What You’ll Do, lines 24–28. The engineer supports testing and design documentation with QA and regulatory colleagues. I’d run reconnection tests on hardware and link requirements to the recorded results.

Control Bionics describes [NeuroNode selections and the Controller app](https://controlbionics.com/neuronode/) under “A sensor that moves with you” and “Wireless software application”. The app graphs signals on iOS and Windows. The company’s [account of facial movement and eye gaze](https://controlbionics.com/users-with-als-are-able-to-utilize-emg-control-with-facial-movement/) describes how a user makes a selection during communication. The [set-up guide](https://controlbionics.com/5-minutes-or-less-setting-up-the-neuronode/) describes graphing activity against a threshold.

The cover letter dated 22 December 2026 in the same application folder proposes testing a Bluetooth interruption during a conversation. The [monitor](project/ABOUT.md) uses generated signals and two local versions of a detector. All packet fields, signal timings, limits and test results belong to this exercise. The scenario makes no claim about a defect in NeuroNode or the behaviour of its firmware.

## Candidate and film

[nathaniel.jpg](nathaniel.jpg) is the Kaluza page’s copy of Nathaniel’s LinkedIn photo. Its bytes match the original `_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. Contact details and immediate availability follow the approved candidate facts. The cover letter describes the Ops Inbox Agent reset check. In `projects/ops-inbox-agent/backend/tests/test_api.py`, lines 193–204, `test_reset_retains_history_and_prevents_stale_approvals` verifies that the old approval receives HTTP 409 after a reset.

The [film](control-bionics.mp4) follows the requested 22-second timing. A two-second opening and eight two-second scenes lead to a four-second contact card. It has 660 H.264 frames at 1920 × 1080 and 30 fps with no audio or captions. The [poster](poster.png) uses the opening frame. The [preview](preview.gif) covers eight seconds. The page waits for the viewer to start playback.
