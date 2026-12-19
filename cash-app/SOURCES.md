# Cash App (Block) · Software Engineer, Financial Platform - Issuing

## Brand

- I downloaded [logo.svg](https://block.xyz/bu_logos/horizontal/Cash_Mono_White.svg) directly from the image above the job title on [Block’s Melbourne listing](https://block.xyz/careers/jobs/5369947008?gh_jid=5369947008). The original white horizontal artwork retains its 357 × 100 view box on black. SHA-256 `a136ecd920837af1d3a00ebaa78593a333366e3d4d4c22cb54cd6209282a038b`.
- [Site CSS](https://cdn.block.xyz/_svelte/e636faaab439c142b98cf7fbc83aed43bd88ac65/_app/immutable/assets/0.CUl7Q-4p.css) declares Cash Sans, #000000 and #FFFFFF. The [careers stylesheet](https://cdn.block.xyz/_svelte/e636faaab439c142b98cf7fbc83aed43bd88ac65/_app/immutable/assets/2.DmHHfWcB.css) includes #F5F5F5. The inline stylesheet on [Cash App’s regional availability page](https://cash.app/) sets the background to #00D64B. That green has a contrast ratio of 10.72 to 1 with black and 1.96 to 1 with white. I used black text on bright green and darkened green to #00682E for links and text on white, giving 6.95 to 1.
- I used [Figtree variable](https://cdn.jsdelivr.net/npm/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2) as a close open substitute for Cash Sans across the page, controls and film. The local file matches the Fontsource download. The [SIL Open Font License](OFL.txt) is included.

## 90-day plan

[Job ad](https://block.xyz/careers/jobs/5369947008?gh_jid=5369947008) · Melbourne, Australia · Req ID R0006772. Line numbers refer to the supplied `applications/2026-12-20/Cash_App/job_description.txt`, including blank lines.

- **Days 1–30** draw on “The Role”, lines 7 and 9, for card issue, activation, real-time authorisation and ownership of a feature. “As a Member Of The Team”, lines 15–17, covers testing and reliability across services.
- **Days 31–60** draw on “As a Member Of The Team”, lines 16–19, and “You Have”, line 31, for tested changes, event-driven correctness and critical review of generated work. “Technologies We Use and Teach”, lines 43 and 46, names Kafka, microservices, Claude and MCP.
- **Days 61–90** draw on “The Role”, line 9, and “As a Member Of The Team”, lines 15–18, for release, maintenance, on-call duties, incidents and postmortems. “Technologies We Use and Teach”, line 44, lists Datadog.

I propose the sequence, idempotency test, duplicate hold prevention, use of Claude through MCP, replay checks, rollback plan and recovery exercise. The ad describes the responsibilities and technologies. It makes no claim about an existing duplicate hold incident or the team’s key format.

## Product and evidence

- [Cash App Card](https://cash.app/card) covers ordering and physical card activation. [Cash App’s guide](https://cash.app/learn/getting-started/what-is-a-cash-app-card) describes spending from a balance and locking the card. The [prepaid card agreement](https://cash.app/us/en/legal/card-agreement) explains how holds affect available funds.
- The [project notes](project/ABOUT.md) describe the in-memory account. I chose the $100 opening balance, $24 tap, lost reply, per-card key scope, consumer and runbook for this exercise. They describe how this code works.
- Nathaniel’s audit log comes from the [Ops Inbox Agent](https://github.com/nkipr4787-bit/ops-inbox-agent) and the supplied candidate facts. The contact details and immediate availability come from the same facts. The portrait is the unchanged `_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`.
- The shared Playwright and FFmpeg renderer produced a silent 1920 × 1080 H.264 film at 30 fps. The requested 22 seconds follow the recent FinXL timing with a two-second opening, eight two-second scenes and a four-second close.
