# Pharma CRM: what is built, what is not

17 December 2026

**The software now covers the sales side of a pharmaceutical company**: doctors, field staff, orders, stockists, samples and analytics, next to the website, billing, stock and production that already existed. Nothing that worked was removed. It has not yet been installed on a real server, so do one trial installation before the first sale.

| Check | Result |
|---|---|
| Server unit tests | 38 of 38 passed |
| API checks of the earlier features | 144 of 144 passed |
| API checks of the new features (permissions, approvals, limits, simultaneous requests, sign-in security, import, capitals) | 55 of 55 passed |
| Browser journeys of the earlier features | 33 of 33 passed |
| Browser journeys of the new features, including phone size and work without a connection | 25 of 25 passed |
| Upgrade of a database filled by the previous version | customer, batch and invoice unchanged; new sale and return on the old batch work |

All browser tests used Microsoft Edge.

## Moved from MySQL to PostgreSQL on 17 December 2026

For hosting on Supabase. All checks above were repeated on PostgreSQL 18, and the API checks also on PostgreSQL 17 set up like Supabase: encrypted connection, no administrator rights, schema "extensions". **A real Supabase project has not been used yet.** Analytics of a whole year with the large data now take 0.9 seconds instead of 5. `scripts/mysql-to-postgres.mjs` takes existing data over; it was tried with the demo company, and all counts and sums were equal.

## Made ready for production on 17 December 2026

No new features; what existed was made dependable.

| Area | Before | Now |
|---|---|---|
| Restore | `restore-disaster.sh --production` printed success and **restored nothing** | `restore.sh` restores. Tried here against a real database: changed and deleted data came back, damaged backups and a wrong confirmation were refused |
| Backup | two scripts, old ones never thinned out, encryption left the readable file | one script: checked, encrypted, thinned out, copied elsewhere, warning on the dashboard |
| Speed with two years of data | analytics took over 4 minutes, orders did not finish | analytics for a month about 1 second, for a year about 6, orders under 0.1 |
| Many people at once | not known | 50 representatives together on a laptop: 95% of requests under 0.2 seconds, no errors |
| Supported versions | Spring Boot 3.4, MySQL 8.0 and Node 20 no longer get security fixes | Spring Boot 4.1 (until July 2027), PostgreSQL 17 (until 2029), Node 24 (until 2028) |
| Passwords | administrators knew the passwords of their staff | own password at the first sign-in |
| Attacks | failed sign-ins left no trace, no content security policy | recorded; injected code cannot load scripts from or send data to other sites |
| Long lists | stock history ended at 300 entries, orders at 500 without a word | period and search; the screen says when there is more |
| Social publishing | a screen that could not publish | removed from the menu until it works |
| Docker | application ran as root, logs could fill the disk | own user, limited logs |

The speed was measured with 100,000 invoices, 300,000 visits, 50,000 orders, 20,000 doctors and 5,000 customers (`scripts/qa/load-data.sql`).

## What was there before

| Area | State found |
|---|---|
| Website, inquiries, dealers, news, gallery, jobs, media | works |
| Sign-in, roles, activity log | works; one role per account, no field roles |
| Customers, GST invoices, returns, payments, credit limit | works; only 4 customer types, no territories |
| Stock by batch and expiry, production, quality, recall | works; one warehouse only |
| Products | no brand, generic name, strength, SKU, price list or larger packs |
| Social publishing | screens existed, sending to the networks did not; now hidden |
| Doctors, territories, field force, tour plans, RCPA, samples, promotion, leads, quotations, orders, schemes, stockist statements, analytics | missing |

## What is built now

Each item has a screen, server rules, database tables, permissions and an automatic check.

| Section of the brief | Built | Not built |
|---|---|---|
| A. Customers | Doctors are separate from customers. Trade customers: chemist, stockist, distributor, wholesaler, C&F agent, hospital, clinic, institution. Territory, representative, supplying stockist, connected doctors, licence with expiry, history, follow-ups, private documents. New customers of the field staff wait for approval | Own extra fields per company |
| B. Products | Brand, generic name, form, strength, SKU, barcode, list prices (MRP, PTR, PTS), division, variants, three larger packs | Prices for one single customer |
| C. Stockists | Approval, territory, licence, credit limit, money due, orders, reported stock, performance | |
| D. Representatives | Profile, manager, division, free choice of area levels, monthly and daily targets, attendance, leave | Leave balances, holiday calendar |
| E. Field work | Monthly plan with week and day view, beats, visits with location at check-in and check-out, duration, products shown, follow-ups, joint visits, day report, approval, team view. Works on the phone without a connection and sends later | App in the Play Store or App Store; route planning |
| F. RCPA | Audit at a chemist, competitors, our share by product and territory, feedback and demand | |
| G. Promotion | Material with versions, source of claims, approval by a second person, expiry, campaigns, record of what was shown | Slides inside the app: material is a PDF or picture |
| H. Samples | Request, approval, dispatch from a batch, receipt, hand-over during a visit, return, register, recall reaches the doctors | |
| I. Sales | Leads, quotations, orders with approval, delivery from the batch that expires first, partial delivery, invoice, returns, payment reminders by WhatsApp link. Primary and secondary sales are separate | Stock is not reserved when an order is approved; it is taken at delivery |
| J. Schemes | Percent slabs, 10+1, free goods of another product, validity, customer types, approval with tax note, cost of each scheme | Rebates over a whole quarter or year |
| K. Expenses | Own vehicle by km rate, other types, receipts, manager, then finance, then paid | |
| L. Inventory | Several warehouses, transfers, low stock, expiry, damaged goods | Goods on the way between two warehouses |
| M. Analytics | Coverage, visits, plan against reality, targets, areas, products, stockists, orders, leads, expenses; all from stored records | |
| 3. Modules | Six modules; a super admin switches them, the server refuses what is off | |
| 4. Integrations | CSV import and export, signed messages to other software (webhooks), e-mail alerts for inquiries, map links, WhatsApp links | WhatsApp Business API, Tally, e-invoice (IRN), e-way bill, online payment |
| 5. Companies | Divisions, areas, warehouses, several roles on one account | See the next section |

## Decisions you should know

- **One installation per customer, as agreed before.** Every company has its own database, which is the strictest separation. One shared server for all companies ("multi-tenant") is not built; changing to it later means changing every table.
- **Permissions are combinations of eight roles.** Single rights cannot be switched one by one.
- **Nobody approves their own request**, not even a super admin.
- **Orders** by billing or administrators are approved at once, unless the manual discount is above the limit in Settings (standard 10%).
- **Stockist figures** are always labelled as reported. They are never mixed with your own stock or sales.
- **Visits are not proof.** GPS can be faked. The software refuses a second visit to the same person on a day and work older than 3 days, and marks visits that are far away, too short, overlapping or impossible to reach in time. The manager decides.
- **Location** is recorded only at the start and end of the day and of each visit.

## Marketing code (UCPMP 2024)

The sample rules come from clause 5.1 of the [official text](https://pharma-dept.gov.in/sites/default/files/UCPMP%202024%20for%20website.pdf) of the Department of Pharmaceuticals.

| Rule | In the software |
|---|---|
| Only to persons qualified to prescribe | Refused without registration number and address of the doctor |
| At most 12 packs of a drug per doctor and year | Refused above 12 within 12 months |
| No hypnotics, sedatives, tranquillisers | Every product must be released for samples; **a person decides this**, the software does not know the class of a medicine |
| Value at most 2% of domestic sales | Shown with a warning, valued at the stockist price; not blocked |
| Record of product, doctor, quantity, date | Register, also as CSV |

There is no function for gifts, hospitality or payments to doctors. The yearly disclosure of marketing expenses is not produced. A lawyer should confirm the company's process; the software supports it but does not make a company compliant.

## Found and fixed while testing

- Three clicks at the same moment on "Deliver and invoice" invoiced the same goods three times. The same weakness existed in samples, leave and daily allowance. All now wait for each other and are covered by a check.
- Wide tables pushed pages beyond the edge of a phone.

## Before the first sale

1. Trial installation on a rented server with Docker, the domain and HTTPS, then `restore.sh --test`. Docker is not available on the development computer. The GitHub workflow installs, backs up and restores with Docker at every push: look at its result under "Actions".
2. Use "My day" for a week with two representatives on real Android phones and an iPhone. Location and work without a connection need HTTPS.
3. Test with a customer's real amount of data. The customer list was measured with 5,000 entries.
4. Have an independent security test done.
5. Agree with the customer on the notice to employees about location data, and on how long it is kept. Nothing is deleted automatically.

## Next steps, in the order companies are likely to ask

1. E-invoice (IRN) and e-way bill, through an approved provider
2. Transfer to Tally
3. WhatsApp Business messages
4. Stock reservation and prices for single customers
