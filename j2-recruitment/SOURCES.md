# J2 Recruitment · Mid-Level Full Stack .NET Developer

## Brand

I saved J2’s [official header PNG](https://www.j2recruitment.com/_ui/images/common/j2-logo.png) unchanged as [logo.png](logo.png). The [homepage](https://www.j2recruitment.com/) uses it in `#header .site-name span`. The original white canvas measures 165 × 160. I kept its proportions and allowed for the white space above and to the left when aligning the mark. SHA-256 is `6a6eb445370e89455b6f0319ac9c761ce13e1df40ec81880825b0bc7b5b99dcd`.

The [site stylesheet](https://www.j2recruitment.com/?css=_global/main.min.css.v.1425296732) sets #E55302 for the orange rule and highlights, #1D1D1B for text, #FFFFFF for the background and #F2F2F2 for controls. I used #AC3B00 for links, buttons and film text. It gives 6.21 to 1 contrast on white and 5.55 to 1 on grey. The lighter #FF9E64 on #1D1D1B gives 8.30 to 1. The film also uses #FFCEB0 for illustrations. The explorer pairs #17613D and #942416 with written results.

J2 specifies `omnes-pro` through its [Typekit kit](https://use.typekit.com/maf7dka.js). The page prefers locally installed [Omnes](https://fonts.adobe.com/fonts/omnes). For the film and browsers without that proprietary face I used [Nunito](https://fontsource.org/fonts/nunito), a rounded sans serif. The [Latin variable WOFF2](https://cdn.jsdelivr.net/npm/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2) is saved as [type.woff2](type.woff2) with its [SIL Open Font Licence](Nunito-OFL.txt). Code uses system monospace.

## 90-day plan

The [SEEK advert](https://au.seek.com/job/96463032) is preserved in `applications/2026-12-22/J2_Recruitment/jd.txt`. Line numbers start at one. Lines 3–8 list the full-time Melbourne hybrid role at $95,000–$105,000 plus superannuation. The opening paragraph on line 10 describes an unnamed Australian cloud software vendor serving enterprise and government clients. J2’s [about page](https://www.j2recruitment.com/about) and [employer services](https://www.j2recruitment.com/employers) describe its recruitment work and software placements.

The proposed work follows the approval-limit question in Nathaniel’s 22 December cover letter. The advertisement describes configurable software. It leaves the product name, customer rules and delivery schedule unspecified.

- **Days 1–30** draw on the opening paragraph and developer requirements, lines 10–16, and the team description on line 21. The ad covers C#, Blazor or a similar framework, APIs, SQL Server and testing. I propose tracing one setting and agreeing two tests with QA.
- **Days 31–60** draw on the developer requirements, lines 11–15 and 20. These cover service boundaries, Entity Framework, query optimisation and authorisation. I propose restricting changes to the customer’s administrators and checking another customer’s limit after an update.
- **Days 61–90** draw on the opening paragraph, line 10, developer requirements, lines 16–19, and team description, line 21. The ad covers production issues, reviewing generated code and working with QA and CloudOps. I propose taking responsibility for a release and using a regression test to review a Copilot change.

## Working project

The [API explorer](project/ABOUT.md) uses local records A and B. The routes, administrator permissions, $250 limit and draft changes are project choices. The SQL and Entity Framework views follow Microsoft’s guidance on [efficient queries](https://learn.microsoft.com/en-us/ef/core/performance/efficient-querying) and [filtered updates](https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete). The notes describe what I’d check in a [SQL Server execution plan](https://learn.microsoft.com/en-us/sql/relational-databases/performance/display-an-actual-execution-plan?view=sql-server-ver17) using the [operator reference](https://learn.microsoft.com/en-us/sql/relational-databases/showplan-logical-and-physical-operators-reference?view=sql-server-ver17). The browser uses an in-memory repository. No live plan or performance result is claimed.

## Candidate and film

[nathaniel.jpg](nathaniel.jpg) is the Kaluza page’s unchanged copy of Nathaniel’s LinkedIn photo. It matches `_assets/nathaniel_800.jpg` byte for byte. SHA-256 is `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The framework supplies the contact details and immediate availability.

The cover letter describes the Ops Inbox Agent refund rule. I verified both amounts against `test_refunds_never_auto_apply` in `projects/ops-inbox-agent/backend/tests/test_intelligence.py`, lines 169–176. Both require human approval. The extra cent triggers senior review. The separate two-customer scenario starts in the next scene.

The [silent film](j2-recruitment.mp4) uses the requested 22 seconds. A two-second opening and eight two-second scenes lead to a four-second contact card. The video contains 660 H.264 frames at 1920 × 1080 and 30 fps with no audio or captions. The [poster](poster.png) shows the opening. The [preview](preview.gif) covers eight seconds. The page starts playback only on request.
