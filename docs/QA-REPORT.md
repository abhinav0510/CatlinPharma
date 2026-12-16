# Quality inspection report

> This report covers the earlier inspection, before roles, stock and billing were added. The current state is in [IMPLEMENTATION-REPORT.md](IMPLEMENTATION-REPORT.md).

16 December 2026

## Verdict

**As received, the project was not safe to put in front of patients or customers.** It showed invented medicine contents, lost dealer applications, and let anyone overwrite customer inquiries. A new production database would not start.

**Now, every feature except social publishing works, and it is ready for a staging server.** Going live still needs your real company data, a legal review, and one test on the actual server (see "Before you go live").

| Check | As received | Now |
|---|---|---|
| API checks (78) | 37 passed | 78 passed |
| Browser scenarios, full user journeys (38) | not run in full; 8 spot checks, below | 38 passed |
| Server unit tests | 4 of 19 could not pass | 26 of 26 passed |
| Start on an empty database | crashed | starts |
| Known vulnerable packages | critical (Next.js and others) | 0 |

Of the 41 API checks that failed at first, 28 were defects and 13 were features that did not exist.

**How it was tested.** The original build and the fixed build ran the same API checks on separate, empty databases. The browser scenarios used Microsoft Edge on the production build of the client, plus a phone-sized screen. The upgrade was also tested on a database created by the old version, and the existing records were kept.

## Critical problems found (all fixed)

| # | Problem | What it meant |
|---|---|---|
| 1 | Products without details showed **invented ingredients** (Paracetamol 500 mg, Phenylephrine 5 mg), side effects and usage | Patient safety risk and legal liability |
| 2 | Every product was labelled "Rx Only", including over-the-counter ones | Wrong regulatory information |
| 3 | A visitor could **overwrite any existing inquiry** through the public form | Loss and falsification of customer data |
| 4 | The "Become a dealer" form said "Application Submitted" but **sent nothing** | Every dealer lead was lost |
| 5 | Social posts were marked PUBLISHED with a made-up ID, but nothing was posted | Staff would believe campaigns were live |
| 6 | The server crashed on any new database (`brochure_url` column missing) | A new production install could not start |
| 7 | `.gitignore` excluded all `.sql` files, so database migrations would never reach GitHub | Deployed server would have no tables |
| 8 | Hidden products, draft articles and hidden gallery posts were readable by anyone | Leak of unreleased products and news |
| 9 | The public site showed sample content as fact: 8 dealers with fake GSTIN and licence numbers, 3 invented founders, partners such as Apollo and AIIMS, "WHO-GMP Certified", "50K+ views" | False claims to customers and regulators |
| 10 | The Next.js version had published critical vulnerabilities | Public site open to known attacks |

## Other defects by feature (all fixed)

| Feature | Defects found |
|---|---|
| Login | No limit on password guesses; a wrong password reloaded the page and hid the error; no way to change a password |
| Errors | Any server error was reported as "not signed in", which logged the admin out |
| Products | `&` and `<` appeared as `&amp;` and `&lt;`; filter tabs were fixed guesses; `javascript:` links accepted |
| Categories | Custom web addresses were reset at every restart; unknown addresses showed a fake category |
| Blogs, gallery | Images from the library were removed from articles; text alignment was lost; category tabs could never match; failed deletes were silent |
| Media | Deleting a file blanked the products using it; names like `www.company.png` were refused; uploaded SVG files could run scripts |
| Inquiries | No spam limit; no phone field on the contact form; newsletter box did nothing |
| Settings | Saving after a failed load would have blanked every setting |
| Dashboard | "2,400 visitors" and "Recent activity" were fixed text |
| Dates | Times were 5 h 30 min off when the server runs in UTC; scheduled posts were stored at the wrong time |
| Navigation | 2 to 10 dead links per page; dealers, blogs and gallery could not be reached from the home page |
| Deployment | The allowed-domain list was not passed on, so any domain other than catlinpharmaceuticals.com would reject logins and forms; the public example secret key was accepted in production; a database password was stored in the code |

## What was added for pharmaceutical use

- **Products:** prescription status (OTC, Rx, Schedule H, H1, X), therapeutic area, storage conditions, licence number, full catalogue with search by ingredient, and an Enquire button.
- **Inquiries:** status from New to Won or Closed, internal notes, search, filters, CSV export and optional e-mail alerts.
- **Side-effect reporting:** a public form. Reports are flagged in red and cannot be deleted while open.
- **Dealers:** real directory managed in the admin panel, plus a working application form.
- **Team:** administrator and editor accounts. Editors cannot see inquiries, settings or accounts.
- **Privacy:** consent recorded on every form, privacy policy and terms pages (drafts).
- **Company data:** name, logo, licence numbers, certificates, figures, partners and leadership come from Settings. Empty blocks are hidden.
- **Search engines:** sitemap, robots file, and site title from Settings.

## Before you go live

1. **Enter your real data** in Admin > Settings. The old site gave three different addresses (Delhi, Mumbai, Noida), so none was kept. Certificates, partners, figures and leadership are empty until you add them.
2. **Review the remaining marketing text**, such as "state-of-the-art manufacturing" and the R&D section. I could not verify it.
3. **Have a lawyer check** the privacy policy, the terms, and what you may publish about prescription medicines.
4. **Name a person responsible for side-effect reports.** The form collects them; it does not submit them to the authorities.
5. **Set up e-mail (SMTP).** Alerts were tested with a local test mail server only.
6. **Test on the real server.** Docker is not installed on this computer, so the Docker images, Nginx, HTTPS and backup scripts were not run. Only the syntax of the changed Docker and GitHub files was checked.
7. **Replace any secret that was used before.** The old database password and example key were in the project files.

## Known limits

- **Social publishing is not available.** It needs approved LinkedIn, Meta and Google developer apps. Posts can be saved as drafts.
- The newsletter form collects addresses; sending newsletters needs a mailing service. Unsubscribe requests are handled by deleting the entry.
- This is a website with lead management. It does not cover orders, stock, batches, invoicing or medical-representative visits.
- Job applicants cannot attach a CV; they can share a profile link.
- Not tested: Safari, Firefox, heavy traffic, and an independent security test.
