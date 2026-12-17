package com.pharmacms.backend.billing;

import com.pharmacms.backend.billing.CustomerController.Customer;
import com.pharmacms.backend.billing.StockService.Batch;
import com.pharmacms.backend.billing.TaxCalculator.Tax;
import com.pharmacms.backend.entity.Setting;
import com.pharmacms.backend.repository.SettingRepository;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Invoices, returns and payments. An issued invoice is never edited or deleted: mistakes are cancelled or
 * returned, so numbers stay consecutive and stock can always be explained.
 */
@Service
public class InvoiceService {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final Set<String> MODES = Set.of("CASH", "UPI", "CARD", "BANK_TRANSFER", "CHEQUE");
    private static final Set<String> PRESCRIPTION_NEEDED = Set.of("PRESCRIPTION", "SCHEDULE_H", "SCHEDULE_H1", "SCHEDULE_X");

    public record Line(Long batchId, Integer quantity, BigDecimal rate, BigDecimal discountPercent) {}
    public record PaymentRequest(BigDecimal amount, String mode, String reference) {}
    public record InvoiceRequest(Long customerId, String customerName, String customerPhone, String patientName, String prescriber,
                                 Boolean pricesIncludeTax, List<Line> items, PaymentRequest payment, String notes) {}
    public record ReturnLine(Long itemId, Integer quantity) {}
    public record ReturnRequest(List<ReturnLine> items, String reason, Boolean restock) {}

    public record Invoice(Long id, String number, LocalDateTime createdAt, String createdBy, String status, String title,
                          String sellerName, String sellerAddress, String sellerPhone, String sellerGstin, String sellerDrugLicense,
                          Long customerId, String customerName, String customerPhone, String customerAddress, String customerGstin,
                          String customerDrugLicense, String placeOfSupply, String patientName, String prescriber, Boolean pricesIncludeTax,
                          BigDecimal taxable, BigDecimal cgst, BigDecimal sgst, BigDecimal igst, BigDecimal roundOff, BigDecimal total,
                          BigDecimal paid, BigDecimal returned, String notes, String cancelReason) {
        BigDecimal balance() { return total.subtract(returned).subtract(paid); }
    }
    public record Item(Long id, Long batchId, String productName, String prescriptionType, String hsnCode, String batchNumber, LocalDate expiryDate,
                       int quantity, int returnedQuantity, BigDecimal mrp, BigDecimal rate, BigDecimal discountPercent, BigDecimal gstRate,
                       BigDecimal taxable, BigDecimal cgst, BigDecimal sgst, BigDecimal igst) {}
    public record Payment(Long id, BigDecimal amount, String mode, String reference, String createdBy, LocalDateTime createdAt) {}
    public record CreditNote(Long id, String number, LocalDateTime createdAt, String reason, Boolean restocked,
                             BigDecimal taxable, BigDecimal cgst, BigDecimal sgst, BigDecimal igst, BigDecimal roundOff, BigDecimal total) {}
    private record ProductInfo(String name, String prescriptionType, String hsnCode, BigDecimal gstRate) {}

    private final JdbcClient db;
    private final StockService stock;
    private final SettingRepository settings;
    private final HtmlSanitizerService sanitizer;
    private final com.pharmacms.backend.core.WebhookService webhooks;

    public InvoiceService(JdbcClient db, StockService stock, SettingRepository settings, HtmlSanitizerService sanitizer, com.pharmacms.backend.core.WebhookService webhooks) {
        this.webhooks = webhooks;
        this.db = db;
        this.stock = stock;
        this.settings = settings;
        this.sanitizer = sanitizer;
    }

    public Map<String, Object> details(long id) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("invoice", db.sql("SELECT * FROM invoices WHERE id = ?").param(id).query(Invoice.class).optional()
                .orElseThrow(() -> new NoSuchElementException("Invoice not found")));
        result.put("items", db.sql("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY id").param(id).query(Item.class).list());
        result.put("payments", db.sql("SELECT * FROM payments WHERE invoice_id = ? ORDER BY id").param(id).query(Payment.class).list());
        result.put("creditNotes", db.sql("SELECT * FROM credit_notes WHERE invoice_id = ? ORDER BY id").param(id).query(CreditNote.class).list());
        return result;
    }

    @Transactional
    public long create(InvoiceRequest request, String user) {
        if (request.items() == null || request.items().isEmpty()) throw new IllegalArgumentException("Add at least one product");
        if (request.items().size() > 200) throw new IllegalArgumentException("An invoice can have 200 lines at most");

        // First statement on purpose: a second invoice for the same customer waits here until the credit limit can be judged
        Customer customer = request.customerId() == null ? null
                : db.sql("SELECT c.*, 0 AS outstanding FROM customers c WHERE id = ? FOR UPDATE").param(request.customerId()).query(Customer.class).optional()
                .orElseThrow(() -> new NoSuchElementException("Customer not found"));
        if (customer != null && !"APPROVED".equals(customer.status())) throw new IllegalStateException("This customer is not approved yet");
        if (customer != null && !customer.isActive()) throw new IllegalStateException("This customer is inactive");

        // Always lock batches in the same order, otherwise two invoices could block each other
        Map<Long, Batch> batches = new TreeMap<>();
        for (Line line : request.items()) {
            if (line.batchId() == null) throw new IllegalArgumentException("Choose a batch for every line");
            batches.put(line.batchId(), null);
        }
        batches.replaceAll((id, ignored) -> stock.lock(id));

        String sellerName = setting("invoice_legal_name", setting("site_name", null));
        if (sellerName == null) throw new IllegalStateException("Enter your company name in Settings before billing");
        String sellerGstin = setting("company_gstin", null);
        // A business without GSTIN, or in the composition scheme, may not charge GST
        boolean chargesGst = sellerGstin != null && !"COMPOSITION".equals(setting("gst_scheme", null));
        String title = chargesGst ? "Tax invoice" : sellerGstin != null ? "Bill of supply" : "Invoice";
        String sellerState = sellerGstin == null ? null : sellerGstin.substring(0, 2);
        String buyerState = customer == null || customer.stateCode() == null ? sellerState : customer.stateCode();
        boolean interState = chargesGst && !sellerState.equals(buyerState);
        boolean taxInclusive = !Boolean.FALSE.equals(request.pricesIncludeTax());

        String patient = text(request.patientName());
        String prescriber = text(request.prescriber());
        Tax sum = Tax.ZERO;
        List<List<Object>> rows = new ArrayList<>();
        for (Line line : request.items()) {
            Batch batch = batches.get(line.batchId());
            ProductInfo product = db.sql("SELECT name, prescription_type, hsn_code, gst_rate FROM products WHERE id = ?")
                    .param(batch.productId()).query(ProductInfo.class).single();
            String label = product.name() + " (batch " + batch.batchNumber() + ")";
            if (line.quantity() == null || line.quantity() <= 0) throw new IllegalArgumentException("Enter a quantity for " + label);
            if (batch.blockedReason() != null) throw new IllegalStateException(label + " is blocked: " + batch.blockedReason());
            if (batch.expiryDate().isBefore(LocalDate.now())) throw new IllegalStateException(label + " has expired and cannot be sold");
            checkPrescription(product, customer, patient, prescriber);
            if (chargesGst && (product.gstRate() == null || product.hsnCode() == null)) {
                throw new IllegalStateException("Enter the HSN code and GST rate of " + product.name() + " in Stock first");
            }
            BigDecimal gstRate = chargesGst ? product.gstRate() : BigDecimal.ZERO;
            BigDecimal rate = line.rate() != null ? line.rate() : taxInclusive ? batch.mrp() : tradeRate(batch, customer);
            if (rate == null) throw new IllegalArgumentException("Enter a price for " + label);
            rate = Amounts.required(rate, "Price of " + label);
            BigDecimal discount = line.discountPercent() == null ? BigDecimal.ZERO : TaxCalculator.money(line.discountPercent());
            if (discount.signum() < 0 || discount.compareTo(HUNDRED) > 0) throw new IllegalArgumentException("Discount must be between 0 and 100");
            BigDecimal unitWithTax = taxInclusive ? rate : rate.multiply(HUNDRED.add(gstRate)).divide(HUNDRED, 2, RoundingMode.HALF_UP);
            if (unitWithTax.compareTo(batch.mrp()) > 0) {
                throw new IllegalArgumentException(label + ": the price with tax (" + unitWithTax + ") is above the MRP (" + batch.mrp() + ")");
            }
            Tax tax = TaxCalculator.line(rate, line.quantity(), discount, gstRate, taxInclusive, interState);
            sum = sum.plus(tax);
            rows.add(Arrays.asList(batch.id(), product.name(), product.prescriptionType(), product.hsnCode(), batch.batchNumber(), batch.expiryDate(),
                    line.quantity(), batch.mrp(), rate, batch.purchasePrice(), discount, gstRate, tax.taxable(), tax.cgst(), tax.sgst(), tax.igst()));
        }
        BigDecimal total = wholeRupees(sum.total());

        PaymentRequest payment = request.payment();
        // A payment without an amount means: paid in full
        BigDecimal paid = payment == null ? BigDecimal.ZERO : payment.amount() == null ? total : Amounts.optional(payment.amount(), "Payment");
        if (paid.compareTo(total) > 0) throw new IllegalArgumentException("The payment is more than the invoice total of " + total);
        BigDecimal due = total.subtract(paid);
        if (due.signum() > 0) {
            if (customer == null) throw new IllegalArgumentException("Choose a saved customer to sell on credit, or take the full payment of " + total);
            BigDecimal open = db.sql("SELECT COALESCE(SUM(total - returned - paid), 0) FROM invoices WHERE customer_id = ? AND status = 'ISSUED'")
                    .param(customer.id()).query(BigDecimal.class).single();
            if (customer.creditLimit().signum() > 0 && open.add(due).compareTo(customer.creditLimit()) > 0) {
                throw new IllegalStateException("Credit limit exceeded: " + open + " is already due, the limit is " + customer.creditLimit());
            }
        }

        String customerName = customer != null ? customer.name() : text(request.customerName());
        if (customerName == null) customerName = patient != null ? patient : "Cash customer";
        String number = nextNumber(setting("invoice_prefix", "INV"));
        long id = insert("""
                INSERT INTO invoices (number, created_at, created_by, title, seller_name, seller_address, seller_phone, seller_gstin, seller_drug_license,
                  customer_id, customer_name, customer_phone, customer_address, customer_gstin, customer_drug_license, place_of_supply,
                  patient_name, prescriber, prices_include_tax, taxable, cgst, sgst, igst, round_off, total, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                Arrays.asList(number, LocalDateTime.now(), user, title, sellerName, setting("office_address", null), setting("contact_phone", null),
                        sellerGstin, setting("drug_license", null),
                        customer == null ? null : customer.id(), customerName,
                        customer == null ? text(request.customerPhone()) : customer.phone(),
                        customer == null ? null : customer.address(), customer == null ? null : customer.gstin(),
                        customer == null ? null : customer.drugLicense(), buyerState, patient, prescriber, taxInclusive,
                        sum.taxable(), sum.cgst(), sum.sgst(), sum.igst(), total.subtract(sum.total()), total, text(request.notes())));
        for (List<Object> row : rows) {
            db.sql("""
                    INSERT INTO invoice_items (invoice_id, batch_id, product_name, prescription_type, hsn_code, batch_number, expiry_date, quantity,
                      mrp, rate, purchase_price, discount_percent, gst_rate, taxable, cgst, sgst, igst)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""").params(prepend(id, row)).update();
            stock.move((Long) row.get(0), -(Integer) row.get(6), "SALE", null, number, null, user);
        }
        if (customer != null) db.sql("UPDATE invoices SET rep_id = ?, territory_id = ? WHERE id = ?").params(Arrays.asList(customer.assignedRepId(), customer.territoryId(), id)).update();
        webhooks.send("invoice.created", details(id));
        if (paid.signum() > 0) savePayment(id, paid, payment.mode(), payment.reference(), user);
        return id;
    }

    /** A positive amount is money received, a negative one money given back after a return. */
    @Transactional
    public void pay(long id, PaymentRequest payment, String user) {
        BigDecimal balance = lockIssued(id).balance();
        BigDecimal amount = payment.amount() == null ? BigDecimal.ZERO : TaxCalculator.money(payment.amount());
        if (amount.signum() == 0) throw new IllegalArgumentException("Enter the amount");
        if (amount.signum() != balance.signum() || amount.abs().compareTo(balance.abs()) > 0) {
            throw new IllegalArgumentException(balance.signum() < 0 ? "You can refund " + balance.negate() + " at most" : "Only " + balance + " is due");
        }
        savePayment(id, amount, payment.mode(), payment.reference(), user);
    }

    /** refundMode says how money that was already received goes back; it is not needed for an unpaid invoice. */
    @Transactional
    public void cancel(long id, String reason, String refundMode, String user) {
        Invoice invoice = lockIssued(id);
        String why = text(reason);
        if (why == null) throw new IllegalArgumentException("Enter the reason");
        if (invoice.returned().signum() > 0) throw new IllegalStateException("This invoice has returns. Return the remaining items instead.");
        for (Item item : itemsInLockOrder(id)) {
            stock.move(item.batchId(), item.quantity(), "INVOICE_CANCELLED", null, invoice.number(), null, user);
        }
        if (invoice.paid().signum() > 0) savePayment(id, invoice.paid().negate(), refundMode, "Invoice cancelled", user);
        db.sql("UPDATE invoices SET status = 'CANCELLED', cancel_reason = ? WHERE id = ?").params(why, id).update();
        webhooks.send("invoice.cancelled", Map.of("id", id, "number", invoice.number(), "reason", why));
    }

    @Transactional
    public void returnItems(long id, ReturnRequest request, String user) {
        Invoice invoice = lockIssued(id);
        String reason = text(request.reason());
        if (reason == null) throw new IllegalArgumentException("Enter the reason");
        Map<Long, Integer> wanted = new HashMap<>();
        for (ReturnLine line : request.items() == null ? List.<ReturnLine>of() : request.items()) {
            if (line.itemId() == null || line.quantity() == null || line.quantity() < 0 || line.quantity() > 100_000_000) {
                throw new IllegalArgumentException("Invalid quantity");
            }
            if (line.quantity() > 0 && wanted.put(line.itemId(), line.quantity()) != null) throw new IllegalArgumentException("An item is listed twice");
        }
        if (wanted.isEmpty()) throw new IllegalArgumentException("Enter the returned quantity");
        boolean restock = Boolean.TRUE.equals(request.restock());

        // Batches before the number: the same lock order as create()
        Tax sum = Tax.ZERO;
        List<List<Object>> rows = new ArrayList<>();
        List<Item> returned = new ArrayList<>();
        boolean everythingReturned = true;
        for (Item item : itemsInLockOrder(id)) {
            int quantity = Objects.requireNonNullElse(wanted.remove(item.id()), 0);
            if (item.returnedQuantity() + quantity < item.quantity()) everythingReturned = false;
            if (quantity == 0) continue;
            if (item.returnedQuantity() + quantity > item.quantity()) {
                throw new IllegalArgumentException("Only " + (item.quantity() - item.returnedQuantity()) + " of " + item.productName() + " can be returned");
            }
            Tax tax = new Tax(share(item.taxable(), item, quantity), share(item.cgst(), item, quantity),
                    share(item.sgst(), item, quantity), share(item.igst(), item, quantity));
            sum = sum.plus(tax);
            rows.add(List.of(item.id(), quantity, tax.taxable(), tax.cgst(), tax.sgst(), tax.igst()));
            returned.add(item);
            if (restock) stock.lock(item.batchId());
        }
        if (!wanted.isEmpty()) throw new IllegalArgumentException("This item is not on the invoice");

        // The last return gives back exactly what is left of the rounded invoice total
        BigDecimal open = invoice.total().subtract(invoice.returned());
        BigDecimal total = everythingReturned ? open : wholeRupees(sum.total()).min(open);
        String number = nextNumber("CN");
        long noteId = insert("""
                INSERT INTO credit_notes (number, invoice_id, created_at, created_by, reason, restocked, taxable, cgst, sgst, igst, round_off, total)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                List.of(number, id, LocalDateTime.now(), user, reason, restock, sum.taxable(), sum.cgst(), sum.sgst(), sum.igst(), total.subtract(sum.total()), total));
        for (int i = 0; i < rows.size(); i++) {
            int quantity = (Integer) rows.get(i).get(1);
            db.sql("INSERT INTO credit_note_items (credit_note_id, invoice_item_id, quantity, taxable, cgst, sgst, igst) VALUES (?, ?, ?, ?, ?, ?, ?)")
                    .params(prepend(noteId, rows.get(i))).update();
            db.sql("UPDATE invoice_items SET returned_quantity = returned_quantity + ? WHERE id = ?").params(quantity, returned.get(i).id()).update();
            if (restock) stock.move(returned.get(i).batchId(), quantity, "CUSTOMER_RETURN", null, number, null, user);
        }
        db.sql("UPDATE invoices SET returned = returned + ? WHERE id = ?").params(total, id).update();
    }

    private static BigDecimal tradeRate(Batch batch, Customer customer) {
        boolean stockist = customer != null && customer.stockist();
        return stockist && batch.stockistPrice() != null ? batch.stockistPrice() : batch.tradePrice();
    }

    /** Sales to a patient need a prescription; sales to the trade need the buyer's drug licence. */
    private void checkPrescription(ProductInfo product, Customer customer, String patient, String prescriber) {
        if (product.prescriptionType() == null || !PRESCRIPTION_NEEDED.contains(product.prescriptionType())) return;
        if (customer != null && customer.trade()) {
            if (customer.drugLicense() == null) {
                throw new IllegalStateException(product.name() + " is a prescription medicine: save the drug licence number of " + customer.name() + " first");
            }
            if (customer.licenseExpiry() != null && customer.licenseExpiry().isBefore(LocalDate.now())) {
                throw new IllegalStateException("The drug licence of " + customer.name() + " expired on " + customer.licenseExpiry());
            }
        } else if (prescriber == null || (patient == null && customer == null)) {
            throw new IllegalArgumentException(product.name() + " is a prescription medicine: enter the patient and the prescribing doctor");
        }
    }

    private Invoice lockIssued(long id) {
        Invoice invoice = db.sql("SELECT * FROM invoices WHERE id = ? FOR UPDATE").param(id).query(Invoice.class).optional()
                .orElseThrow(() -> new NoSuchElementException("Invoice not found"));
        if (!"ISSUED".equals(invoice.status())) throw new IllegalStateException("This invoice is cancelled");
        return invoice;
    }

    private void savePayment(long invoiceId, BigDecimal amount, String mode, String reference, String user) {
        if (mode == null || !MODES.contains(mode)) throw new IllegalArgumentException("Choose how it was paid");
        db.sql("INSERT INTO payments (invoice_id, amount, mode, reference, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)")
                .params(Arrays.asList(invoiceId, amount, mode, text(reference), user, LocalDateTime.now())).update();
        db.sql("UPDATE invoices SET paid = paid + ? WHERE id = ?").params(amount, invoiceId).update();
        webhooks.send("payment.received", Map.of("invoiceId", invoiceId, "amount", amount, "mode", mode));
    }

    /** INV/26-27/00001: restarts every financial year (1 April) and stays within the 16 characters GST allows. */
    public String nextNumber(String prefix) {
        LocalDate today = LocalDate.now();
        int start = today.getMonthValue() >= 4 ? today.getYear() : today.getYear() - 1;
        String series = String.format("%s/%02d-%02d", prefix, start % 100, (start + 1) % 100);
        db.sql("INSERT INTO document_counters (series, last_number) VALUES (?, 1) ON CONFLICT (series) DO UPDATE SET last_number = document_counters.last_number + 1").param(series).update();
        int number = db.sql("SELECT last_number FROM document_counters WHERE series = ?").param(series).query(Integer.class).single();
        return series + "/" + String.format("%05d", number);
    }

    private List<Item> itemsInLockOrder(long invoiceId) {
        return db.sql("SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY batch_id, id FOR UPDATE").param(invoiceId).query(Item.class).list();
    }

    private static BigDecimal share(BigDecimal amount, Item item, int quantity) {
        return TaxCalculator.returnedShare(amount, item.quantity(), item.returnedQuantity(), quantity);
    }

    private static BigDecimal wholeRupees(BigDecimal amount) {
        return amount.setScale(0, RoundingMode.HALF_UP).setScale(2);
    }

    private static List<Object> prepend(Object first, List<Object> rest) {
        List<Object> all = new ArrayList<>(rest);
        all.add(0, first);
        return all;
    }

    private long insert(String sql, List<Object> params) {
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        db.sql(sql).params(params).update(key, "id");
        return Objects.requireNonNull(key.getKey()).longValue();
    }

    private String setting(String key, String fallback) {
        return settings.findById(key).map(Setting::getValue).filter(v -> !v.isBlank()).orElse(fallback);
    }

    private String text(String value) {
        String clean = sanitizer.sanitizePlainText(value);
        return clean == null || clean.isBlank() ? null : clean;
    }
}
