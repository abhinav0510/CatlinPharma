# Setting up a new customer

Every customer gets their own copy: own server, own database, own domain. Copies share nothing.

## 1. Copy the project

Give each customer a separate Git repository made from this one, so that a redesign for one customer never reaches another. Keep bug fixes in the original and merge them into the copies.

## 2. Install it

Follow "Deploy" in the [README](../README.md), or [Supabase, Render and Vercel](SUPABASE.md).

## 3. Create the super admin

In a terminal, in the project folder:

| Where it runs | Command |
|---|---|
| Docker, Linux server | `./scripts/create-super-admin.sh` |
| Docker, Windows | `.\scripts\create-super-admin.ps1 -Docker` |
| Developer computer, Windows | `.\scripts\create-super-admin.ps1` |

It asks for e-mail, name and password (12 characters or more; nothing is shown while you type). Running it again with the same e-mail sets a new password, which is also the way back in after a lost one. An existing account of any role can be promoted the same way.

Super admins can only be created here, never on the website.

## 4. Enter the customer's data

Sign in at `/admin`. "Before you go live" on the dashboard lists what is missing. In **Settings**:

- name, logo, three brand colours, headline and home page picture
- **type of business**: "Manufacturer" is the standard; it shows the Production screen and the production and research sections of the website. Check that these texts are true for the customer
- address, GSTIN, drug licence, GST scheme, invoice prefix, bank details for invoices
- **modules** on or off (super admin only): stock and billing; doctors and leads; field force; promotion and samples; orders, schemes and stockists; analytics
- levels of the sales area, rupees per km, discount limit for orders, radius for visit warnings

Then create the owner's account as **Administrator** on the Team page.

For a company with field staff, in this order:

1. **Organisation > Areas and divisions**: zones, regions, areas, territories.
2. **Team & password**: accounts with the roles Sales manager and Medical representative.
3. **Organisation > People**: who reports to whom, and the territory of each person.
4. **Import**: products, customers and doctors from a spreadsheet, with the templates offered there.
5. **Stock > Products > Edit**: list prices, larger packs, and which products may be given as samples.
6. Representatives open `/admin` on their phone, sign in, allow location access and add the page "My day" to the home screen. They must open it once with a connection; after that it also works without.

## 5. Give it the customer's face

Most customers need only Settings: name, logo, three colours, headline. **The 3D objects take on the main colour by themselves**; no new pictures are needed. A picture under "Home page product picture link" replaces the strip at the top of the home page.

| What | Where in `client/src` |
|---|---|
| Design language, colours, buttons, cards | `app/globals.css`; the rules are in the comment at the top |
| Home page | `app/page.js` |
| Opening of the inner pages | `components/site/PageHero.js` |
| Header, menu, footer, logo | `components/site/` |
| Which object stands for which product group | `renderFor` in `components/three/Render.js`, by words in the name of the group |

Check that the sentences on the home page and under "About" are true for the customer. `app/admin` is shared by all customers.

### New or changed 3D objects

The objects are made by a script, `design/blender/pharma.py` (Blender 5.2, graphics card recommended). Every object is one function, for example `a_syrups`.

```powershell
blender -b -P design/blender/pharma.py -- renders syrups     # one object, about half a minute; without a name everything, about 25 minutes
$env:BLENDER = "D:\Blender\blender.exe"; node design/blender/pack.mjs renders syrups
```

The second command writes to `client/public/3d`.

## Roles

| | Super admin | Administrator | Quality | Production | Billing | Editor |
|---|---|---|---|---|---|---|
| Receive material, record production | yes | yes | | yes | | |
| Approve material and batches, block a batch | yes | yes | yes | | | |
| Invoices, stock, customers | yes | yes | | | yes | |
| Cancel invoices, reports | yes | yes | | | | |
| Website content | yes | yes | | | | yes |
| Inquiries, settings | yes | yes | | | | |
| Create and change accounts | all below | all below | | | | |
| Activity log, billing module on or off | yes | | | | | |

| | Super admin, administrator | Sales manager | Medical representative | Billing | Quality |
|---|---|---|---|---|---|
| Doctors, visits, tour plans, RCPA | all | own team | own | | |
| Customers, leads, orders | all | own team | own | all | |
| Approve plans, reports, leave, samples | yes | own team | | | |
| Approve orders | yes | own team | | yes | |
| Approve new customers and schemes, finance check of expenses | yes | | | yes | |
| Approve promotional material | yes | | | | yes |
| Deliver and invoice orders, send samples | yes | | | yes | |
| Areas, reporting lines, import | yes | | | | |

One account can have several roles (Team & password > Additional roles). An account that is switched off keeps its records; a person with records cannot be deleted.

The first password of a new account is temporary: the person chooses an own one at the first sign-in, so nobody else knows it. Failed sign-ins appear in the activity log.

Nobody can approve a lot they received or release a batch they recorded, not even a super admin. Every customer therefore needs **at least two accounts**.

## How an order runs

1. The representative enters the order or a quotation. Price list and schemes are applied by the software.
2. The manager or billing approves it under **Approvals**.
3. Billing opens the order and presses "Deliver and invoice". The batch that expires first is used; what is missing stays open.
4. Payments are entered on the invoice. **Orders > Money to collect** lists what is overdue.

An order "delivered by" a stockist is a secondary order. It is never invoiced here. Once a month, enter the stock and sales statement of every stockist under **Stockists**.

## How a batch runs

1. Production > Materials: add the raw and packing materials once.
2. Receive material: the lot goes into quarantine.
3. Quality approves the lot with the number of its test report.
4. Start a batch: product, batch number, dates, prices and the approved lots used.
5. Open the batch and enter the packs produced.
6. Quality releases it with the number of its test report. The packs appear in Stock with their material cost and can be sold.
7. If something is wrong later: Production > Recall lists every buyer of the batch and blocks it.

## What the customer must check themselves

- HSN code and GST rate of every product, and the invoice layout: with their accountant
- Privacy policy, terms and every claim about a medicine: with their lawyer
- Who answers side-effect reports
- Whether their registers may be kept electronically: with their drug inspector

## Not included

Complete batch manufacturing records (step by step instructions, in-process checks, machine and cleaning logs), laboratory test results, electronic signatures and validation as required for GMP audits: the company must keep its approved records for these. Recipes, production planning.

Online payment, purchase orders, supplier accounts, GST returns, e-invoices (IRN) and e-way bills, bookkeeping, salaries, several companies or GSTINs in one installation. See also [what is built and what is not](IMPLEMENTATION-REPORT.md). Customers who must issue e-invoices still need other software for that.
