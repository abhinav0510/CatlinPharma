# Showing the product

```powershell
$env:SPRING_DATASOURCE_PASSWORD = "<password of the PostgreSQL user postgres>"
.\scripts\demo\demo.ps1          # fresh demo, takes about three minutes
.\scripts\demo\demo.ps1 -Keep    # starts the last demo again
# PostgreSQL on another port:  -DatabasePort 5433
```

Open http://localhost:3000. The demo uses its own database; nothing else is changed. Run it **fresh on the day of the meeting**, at 2 a.m. or later, so that "today" has data. It needs the internet for the icons.

The company, people and medicines are invented and the phone numbers do not exist. For a real WhatsApp message, enter your own number at a customer first.

| Account | Password | Shows |
|---|---|---|
| super@demo.test | Demo#1234567 | everything, modules on and off |
| anita@demo.test (owner) | Demo#12345 | dashboard, analytics, settings |
| meera@demo.test (sales manager) | Demo#12345 | own team, approvals |
| ravi@demo.test (representative) | Demo#12345 | My day; he has not started yet |
| bina@demo.test (billing) | Demo#12345 | orders, invoices, stock |
| kavita@demo.test (quality) | Demo#12345 | release of batches and material |
| suresh@demo.test (factory) | Demo#12345 | production |

## A tour of 15 minutes

1. **Owner:** website (scroll slowly: the strip closes; point at a product group: the medicine comes out of its cavity), then Dashboard and Analytics. Three months of sales, representatives against their targets.
2. **Representative** (narrow the browser window, or the phone view of the browser): Start the day, check in at a doctor, note the product shown, check out. Switch the connection off and on again: the work is kept and sent later.
3. **Representative:** New order with 10 Democard 50. One pack free is added by the scheme.
4. **Manager:** Approvals, approve the order. Team activity shows who is where, and the visit with a warning.
5. **Billing:** open the order, "Deliver and invoice", print the GST invoice. The batch that expires first was used.
6. **Factory and quality:** batch DC5002 waits for quality. Suresh cannot release it, Kavita can. Then Recall: who received a batch.
7. **Super admin:** Settings, switch a module off. Every company pays for what it needs.

## Say it as it is

Not included yet: e-invoice and e-way bill, Tally, WhatsApp Business messages, online payment, an app in the Play Store. The software supports the sample rules of UCPMP 2024; it does not make a company compliant by itself.
