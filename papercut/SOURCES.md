# PaperCut Software · Software Engineer

## Brand

- [logo.svg](logo.svg) is the complete inline SVG from the [PaperCut homepage](https://www.papercut.com/), in the desktop navigation under `svg.c-nav-bar__desktop__logo__icon`. I kept its 188 × 56 view box, artwork, colours and proportions unchanged. The SHA-256 digest is `670b536014fe3939db05473d4449eef29f0d555cdaa990b5d6bbb887c3e95edb`.
- [Site CSS](https://www.papercut.com/about/css/main.css) and the logo supply charcoal #3B3B3D, bright green #27AA27 and green #19892B. I used the darker primary green #006316 for text, links and buttons to increase contrast on white and pale green #E8F4E9. The printer uses #C6E8C8 and the film also uses #A1DAA6. The lighter greens carry no essential text on white.
- [PaperCut’s font request](https://fonts.googleapis.com/css?family=Barlow:400,600,700%7CSource+Sans+Pro:400,600,700%7CSource+Code+Pro&display=swap) includes both families. I used [Barlow Bold](https://fonts.gstatic.com/s/barlow/v13/7cHqv4kjgoGqM7E3t-4s51op.ttf) for headings and Source Sans Pro [Regular](https://fonts.gstatic.com/s/sourcesanspro/v24/6xK3dSBYKcSV-LCoeQqfX1RYOo3qOK7g.ttf) and [Semibold](https://fonts.gstatic.com/s/sourcesanspro/v24/6xKydSBYKcSV-LCoeQqfX1RYOo3i54rwlxdr.ttf) for body text and controls. Local copies use the SIL Open Font License, with the [Barlow](Barlow-OFL.txt) and [Source Sans Pro](SourceSansPro-OFL.txt) notices included.

## 90-day plan

[Job ad](https://jobs.smartrecruiters.com/PaperCutSoftware/744000163810769-software-engineer) · saved as `applications/2026-12-18/_ads/PaperCut.txt` on 18 December 2026.

- Days 1–30 draw on Job Description lines 27–29 and 35. The role involves listening to customers, discussing opportunities with partners and making product decisions with colleagues.
- Days 31–60 draw on Job Description lines 36–38 and “A little about you” lines 42–44. Design notes, tests, code reviews and finding the cause of a failure all belong to the role.
- Days 61–90 draw on lines 36–38 and 43–45, covering deployment, ownership, product quality and sharing what the team learns.

I chose a missing confirmation as a scenario to investigate. The receipt lookup, regression test and rollout sequence are my proposals. The listing leaves the team and product assignment open.

## Product and evidence

- [PaperCut Hive sustainable printing](https://www.papercut.com/products/hive/sustainable-printing/) describes holding print jobs until collection in offices and schools. [Secure Print Release](https://www.papercut.com/help/manuals/pocket-hive/overview/print-security/about-secure-print-release/) covers changing copies and sides at release. [Job timeout](https://www.papercut.com/help/manuals/pocket-hive/overview/print-security/about-deleting-print-jobs-automatically/) explains expiry for unclaimed jobs.
- [Print release queue](project/ABOUT.md) uses local jobs and a printer model I wrote to explore retries. Job IDs, timing, receipts and failures are illustrative inputs. The sheet totals are calculations within that model. They say nothing about PaperCut’s internal implementation or measured customer savings.
- The silent film uses my [Ops Inbox Agent](https://github.com/nkipr4787-bit/ops-inbox-agent) audit log as personal evidence, also recorded in the Facts section of `demos/FRAMEWORK.md`. The portrait is the unchanged `demos/_assets/nathaniel_800.jpg`, SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`.
