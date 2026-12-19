# Cipher Recruitment · Full Stack Engineer

## Brand

- The [LinkedIn listing](https://www.linkedin.com/jobs/view/4502088256) identifies [Cipher Recruitment](https://www.linkedin.com/company/cipher-recruit) in its JobPosting structured data. The `hiringOrganization.logo` field gives the [official company image](https://media.licdn.com/dms/image/v2/D560BAQG_r-7I9ekuLw/company-logo_200_200/B56Z.rLYPtHYAE-/0/1785283314944?e=2147483647&v=beta&t=154hbFIjAh_dWgtVY7n_yjEyHGYvmsdzvvz9GcZjkm0). LinkedIn serves a 200 × 200 JPEG. I saved the decoded RGB pixels as [logo.png](logo.png), checked pixel equality and retained the square proportions, white background and full margins. Source SHA-256 `667565bfee08e964f69f19be62237218597d16e6693b072f6f5fec0894c6110d`. PNG SHA-256 `f5d370dbc11a08ce61b0f2e5bc128802f448a016dabb414a60644a8c881038fa`.
- I could not obtain a brand stylesheet from [cipherrecruitment.com.au](https://cipherrecruitment.com.au/). The ad’s [email domain](https://cipherrecruit.com.au/) led to a parking page. The listing’s [Site CSS](https://static.licdn.com/aero-v1/sc/h/cs8dhwwr1omhd9xt0r48ytbtj) includes Roboto in `--artdeco-typography-sans`. I used [Roboto variable Latin](https://cdn.jsdelivr.net/npm/@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2) as an open substitute across the page, console and film. Cipher’s own typeface is unverified. The local [type.woff2](type.woff2) matches the download. The [SIL Open Font Licence](OFL.txt) accompanies it. Queries use the system monospace face.
- I measured cyan #02D4FE, ink #121316 and white #FFFFFF in the artwork. These are estimates from the image. The closing button uses ink on cyan at 10.48 to 1. For links and actions I darkened cyan to #00667B, giving 6.59 to 1 against white and 6.13 to 1 against the pale #ECF9FC background. The console adds #425761 for secondary text and #923D0D for incident text, with explicit status words. The device drawings use #FFBA63 to distinguish an overdue or rejected update.

## 90-day plan

[Job ad](https://au.linkedin.com/jobs/view/full-stack-engineer-at-cipher-recruitment-4502088256) · Full Stack Engineer, listed as Full Stack Developer / Tech Support in the body. Line numbers include blank lines in the supplied `applications/2026-12-20/Cipher_Recruitment/job_description.txt`.

The opening, lines 27–33, specifies Southbank, Melbourne, two office days each week, 70% hands-on development, 20% technical support and 10% team mentoring and collaboration. “About the Opportunity”, lines 37–41, describes an unnamed client serving global enterprises with workplace booking hardware, mobile applications and cloud platforms.

- **Days 1–30** draw on “Hands-on Development”, lines 51–55, for React Native, Node.js, SQL Server and MongoDB. “Team (10%) & Tech (20%) Support”, lines 58–64, covers pairing, production troubleshooting and client workflows. I propose tracing a booking and writing a regression test with another developer.
- **Days 31–60** draw on “Hands-on Development”, lines 52–56, for API work, React, React Native and CI/CD. Returning the original ID on retries, showing pending updates and exercising conflicts in the pipeline are my proposed changes.
- **Days 61–90** draw on “Hands-on Development”, lines 51 and 54, for Azure and Kubernetes, “Team (10%) & Tech (20%) Support”, lines 60–64, for reviews and client troubleshooting, and “What Makes You Stand Out?”, lines 72–75, for deployment and quality ownership. I propose monitoring delayed updates and confirming the outcome with the client.

## Product and customer context

[Cipher’s profile](https://www.linkedin.com/company/cipher-recruit) identifies the firm as a recruiter. Its [workplace technology implementation listing](https://au.linkedin.com/jobs/view/technical-implementation-lead-saas-software-at-cipher-recruitment-4502086420) describes enterprise deployments and customer handover. The engineering ad does not name the client. I used the engineering ad as the source for the role and did not attribute either system or any customers to Cipher.

The [booking console](project/ABOUT.md) uses local room and desk records. The time slots, incidents, panel behaviour, API responses, data model and 500 ms deadline illustrate my proposed approach. No production connections, customer information or performance claims are involved.

## Film and candidate

The opening and poster use the original logo and Nathaniel’s supplied portrait. The unchanged `_assets/nathaniel_800.jpg` is served as [nathaniel.jpg](nathaniel.jpg), SHA-256 `16d48eafdd865c55ab26c2be21f81d33f4a28975e127826ab3866eb4f1ea27db`. The [Ops Inbox Agent](https://github.com/nkipr4787-bit/ops-inbox-agent) audit log, availability and contact details come from the supplied candidate facts.

I followed the requested short timing and the repository’s recent Playwright canvas and FFmpeg builds. A two-second opening and eight two-second scenes lead to a four-second contact card. The silent film runs 22 seconds at 1920 × 1080, H.264, 30 fps. The GIF covers the first eight seconds. Playback starts only on request.
