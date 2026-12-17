package com.pharmacms.backend.trade;

import com.pharmacms.backend.billing.CustomerController;
import com.pharmacms.backend.billing.InvoiceService;
import com.pharmacms.backend.core.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * READ_COMMITTED here and in the field and sample code: after waiting for a lock, every check must see what the other request
 * has just stored. With the MySQL default it would still see the state from before the wait.
 *
 * Quotations and orders. An order without a supplier is a primary sale: we deliver and invoice it. With a supplier it is a
 * secondary order: that stockist delivers, so it never touches our stock, invoices or sales figures.
 */
@RestController
@RequestMapping("/api/orders")
public class OrderController {
    public record Line(Long productId, Integer quantity, BigDecimal rate, BigDecimal discountPercent) {}
    public record Order(String kind, Long customerId, Long supplierId, Long leadId, LocalDate validUntil, String notes, List<Line> items) {}
    public record Fulfil(Long warehouseId) {}
    private record Priced(long productId, String name, int quantity, BigDecimal rate, BigDecimal manual, BigDecimal percent, BigDecimal gst, BigDecimal taxable, Long schemeId, String scheme) {}
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    // The index is named because MySQL avoids it while most invoice lines have no order, and then reads the whole table for every line
    static final String DELIVERED = "(SELECT COALESCE(SUM(ii.quantity), 0) FROM invoice_items ii FORCE INDEX (fk_item_order_item) JOIN invoices inv ON inv.id = ii.invoice_id WHERE ii.order_item_id = i.id AND inv.status = 'ISSUED')";

    private final Sql sql;
    private final Scope scope;
    private final InvoiceService invoices;
    private final Notifier notifier;
    private final WebhookService webhooks;
    private final Modules modules;

    public OrderController(Sql sql, Scope scope, InvoiceService invoices, Notifier notifier, WebhookService webhooks, Modules modules) {
        this.sql = sql;
        this.scope = scope;
        this.invoices = invoices;
        this.notifier = notifier;
        this.webhooks = webhooks;
        this.modules = modules;
    }

    @GetMapping
    public List<Row> list(@RequestParam LocalDate from, @RequestParam LocalDate to, @RequestParam(defaultValue = "") String status, @RequestParam(defaultValue = "") String q) {
        return sql.rows("SELECT o.*, c.name AS customer, s.name AS supplier, u.name AS who, (SELECT COALESCE(SUM(i.quantity), 0) FROM order_items i WHERE i.order_id = o.id) AS ordered,"
                + " (SELECT COALESCE(SUM(" + DELIVERED + "), 0) FROM order_items i WHERE i.order_id = o.id) AS delivered FROM sales_orders o JOIN customers c ON c.id = o.customer_id LEFT JOIN customers s ON s.id = o.supplier_id JOIN users u ON u.id = o.user_id"
                + " WHERE o.created_at >= :from AND o.created_at < :to AND (:status = '' OR o.status = :status) AND (:q = '%%' OR o.number LIKE :q OR c.name LIKE :q) AND " + Scope.orders("o") + " ORDER BY o.id DESC LIMIT 500",
                "from", from.atStartOfDay(), "to", to.plusDays(1).atStartOfDay(), "status", status, "q", Sql.like(q), scope.me().params());
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@PathVariable long id) {
        Row o = sql.row("Order", "SELECT o.*, c.name AS customer, c.phone AS customer_phone, c.address AS customer_address, c.gstin AS customer_gstin, s.name AS supplier, u.name AS who, q.number AS quote FROM sales_orders o JOIN customers c ON c.id = o.customer_id"
                + " LEFT JOIN customers s ON s.id = o.supplier_id JOIN users u ON u.id = o.user_id LEFT JOIN sales_orders q ON q.id = o.quote_id WHERE o.id = :id AND " + Scope.orders("o"), "id", id, scope.me().params());
        return Map.of("order", o, "items", sql.rows("SELECT i.*, p.name AS product, p.pack_size, s.name AS scheme, " + DELIVERED + " AS delivered FROM order_items i JOIN products p ON p.id = i.product_id LEFT JOIN schemes s ON s.id = i.scheme_id WHERE i.order_id = :id ORDER BY i.id", "id", id),
                "invoices", sql.rows("SELECT id, number, status, total, created_at FROM invoices WHERE order_id = :id ORDER BY id", "id", id));
    }

    // ---- prices ----

    private List<Priced> price(Scope.Me me, Row customer, List<Line> lines) {
        if (lines == null || lines.isEmpty() || lines.size() > 100) throw new IllegalArgumentException("Add 1 to 100 products");
        boolean stockist = CustomerController.STOCKISTS.contains(customer.str("type"));
        String list = stockist ? "pts" : "ptr";
        List<SchemeEngine.Scheme> schemes = sql.rows("SELECT s.*, f." + list + " AS free_rate FROM schemes s LEFT JOIN products f ON f.id = s.free_product_id WHERE s.status = 'APPROVED' AND :today BETWEEN s.from_day AND s.to_day AND FIND_IN_SET(:type, s.customer_types)",
                        "today", LocalDate.now(), "type", customer.str("type")).stream()
                .map(s -> new SchemeEngine.Scheme(s.id("id"), s.id("productId"), s.num("minQuantity"), s.dec("discountPercent"), s.get("freeQuantity") == null ? 0 : s.num("freeQuantity"), s.id("freeProductId"), s.dec("freeRate"))).toList();
        List<Priced> result = new ArrayList<>();
        Set<Long> seen = new HashSet<>();
        for (Line l : lines) {
            if (!seen.add(Sql.need(l.productId(), "Product"))) throw new IllegalArgumentException("A product is listed twice");
            Row p = product(l.productId(), list);
            if (l.quantity() == null || l.quantity() <= 0 || l.quantity() > 10_000_000) throw new IllegalArgumentException("Enter a quantity for " + p.str("name"));
            // Only the office may depart from the price list; everyone else uses the discount, which is visible to the approver
            BigDecimal rate = me.office() && l.rate() != null ? l.rate() : p.dec("price");
            if (rate == null) throw new IllegalStateException("Enter the " + (stockist ? "stockist" : "retailer") + " price of " + p.str("name") + " in Stock first");
            if (rate.signum() <= 0 || (p.dec("mrp") != null && rate.compareTo(p.dec("mrp")) > 0)) throw new IllegalArgumentException("Check the price of " + p.str("name"));
            rate = rate.setScale(2, RoundingMode.HALF_UP);
            BigDecimal manual = l.discountPercent() == null ? BigDecimal.ZERO : l.discountPercent().setScale(2, RoundingMode.HALF_UP);
            if (manual.signum() < 0 || manual.compareTo(HUNDRED) >= 0) throw new IllegalArgumentException("Discount must be between 0 and 99");
            SchemeEngine.Benefit benefit = SchemeEngine.best(schemes, l.productId(), l.quantity(), rate).orElse(null);
            BigDecimal percent = benefit == null ? manual : SchemeEngine.combine(manual, benefit.percent());
            Long schemeId = benefit == null ? null : benefit.scheme().id();
            result.add(line(p, l.quantity(), rate, manual, percent, schemeId));
            if (benefit != null && benefit.freeQuantity() > 0) {
                Row free = benefit.scheme().freeProductId() == null ? p : product(benefit.scheme().freeProductId(), list);
                BigDecimal freeRate = free == p ? rate : free.dec("price");
                if (freeRate == null) throw new IllegalStateException("Enter the price of " + free.str("name") + " in Stock first");
                result.add(line(free, benefit.freeQuantity(), freeRate, BigDecimal.ZERO, HUNDRED, schemeId));
            }
        }
        return result;
    }

    private Row product(long id, String list) {
        return sql.row("Product", "SELECT id, name, mrp, gst_rate, " + list + " AS price FROM products WHERE id = :id AND is_active", "id", id);
    }

    private Priced line(Row p, int quantity, BigDecimal rate, BigDecimal manual, BigDecimal percent, Long schemeId) {
        BigDecimal taxable = rate.multiply(BigDecimal.valueOf(quantity)).multiply(HUNDRED.subtract(percent)).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        String scheme = schemeId == null ? null : sql.value(String.class, "SELECT name FROM schemes WHERE id = :id", "id", schemeId);
        return new Priced(p.id("id"), p.str("name"), quantity, rate, manual, percent, p.dec("gstRate") == null ? BigDecimal.ZERO : p.dec("gstRate"), taxable, schemeId, scheme);
    }

    private static BigDecimal gst(List<Priced> lines) {
        return lines.stream().map(l -> l.taxable().multiply(l.gst()).divide(HUNDRED, 2, RoundingMode.HALF_UP)).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static BigDecimal taxable(List<Priced> lines) {
        return lines.stream().map(Priced::taxable).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /** What an order would cost, with the schemes that apply */
    @PostMapping("/preview")
    public Map<String, Object> preview(@RequestBody Order o) {
        Scope.Me me = scope.me();
        List<Priced> lines = price(me, buyer(me, o), o.items());
        return Map.of("lines", lines, "taxable", taxable(lines), "gst", gst(lines), "needsApproval", needsApproval(me, lines));
    }

    private Row buyer(Scope.Me me, Order o) {
        Row c = scope.customer(me, Sql.need(o.customerId(), "Customer"));
        if ("PATIENT".equals(c.str("type"))) throw new IllegalArgumentException("Orders are for trade customers. Bill a patient directly.");
        return c;
    }

    private boolean needsApproval(Scope.Me me, List<Priced> lines) {
        BigDecimal limit = new BigDecimal(sql.setting("crm_discount_limit", "10"));
        return !me.office() || lines.stream().anyMatch(l -> l.manual().compareTo(limit) > 0);
    }

    // ---- create ----

    @PostMapping
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Long> create(@RequestBody Order o) {
        Scope.Me me = scope.me();
        boolean quote = "QUOTE".equals(Sql.oneOf(o.kind(), Set.of("QUOTE", "ORDER"), "kind"));
        Row customer = buyer(me, o);
        if (!customer.yes("isActive")) throw new IllegalStateException("This customer is inactive");
        if (!quote && !"APPROVED".equals(customer.str("status"))) throw new IllegalStateException("This customer is not approved yet. A quotation is possible.");
        if (o.supplierId() != null) {
            if (quote) throw new IllegalArgumentException("A quotation is always from your own company");
            Row supplier = scope.customer(me, o.supplierId());
            if (!CustomerController.STOCKISTS.contains(supplier.str("type")) || supplier.id("id").equals(customer.id("id"))) throw new IllegalArgumentException("Choose a stockist as supplier");
            if (CustomerController.STOCKISTS.contains(customer.str("type"))) throw new IllegalArgumentException("Secondary orders come from shops, clinics and hospitals");
        }
        if (o.leadId() != null) sql.row("Lead", "SELECT id FROM leads l WHERE id = :id AND " + Scope.orders("l"), "id", o.leadId(), me.params());
        if (quote && (o.validUntil() == null || o.validUntil().isBefore(LocalDate.now()))) throw new IllegalArgumentException("Enter until when the quotation is valid");
        List<Priced> lines = price(me, customer, o.items());
        boolean approval = !quote && needsApproval(me, lines);
        long id = save(me.id(), quote, o, null, lines, quote ? "OPEN" : approval ? "PENDING" : "APPROVED");
        if (quote && o.leadId() != null) sql.run("UPDATE leads SET stage = 'QUOTED' WHERE id = :id AND stage IN ('NEW', 'QUALIFIED')", "id", o.leadId());
        announce(me, id, approval, quote);
        return Map.of("id", id);
    }

    private void announce(Scope.Me me, long id, boolean approval, boolean quote) {
        if (quote) return;
        Row o = sql.row("Order", "SELECT id, number, taxable FROM sales_orders WHERE id = :id", "id", id);
        if (approval) notifier.tellSuperior(me.id(), "Order " + o.str("number") + " waits for approval", "/admin/approvals");
        else webhooks.send("order.approved", o);
    }

    private long save(long userId, boolean quote, Order o, Long quoteId, List<Priced> lines, String status) {
        long id = sql.insert("sales_orders", "number", invoices.nextNumber(quote ? "QT" : "SO"), "kind", quote ? "QUOTE" : "ORDER", "user_id", userId, "customer_id", o.customerId(), "supplier_id", o.supplierId(), "lead_id", o.leadId(),
                "quote_id", quoteId, "status", status, "taxable", taxable(lines), "gst", gst(lines), "valid_until", quote ? o.validUntil() : null, "notes", sql.text(o.notes()), "created_at", LocalDateTime.now());
        for (Priced l : lines) {
            sql.insert("order_items", "order_id", id, "product_id", l.productId(), "quantity", l.quantity(), "rate", l.rate(), "manual_discount", l.manual(), "discount_percent", l.percent(), "gst_rate", l.gst(), "taxable", l.taxable(), "scheme_id", l.schemeId());
        }
        return id;
    }

    private Row lock(Scope.Me me, long id, String kind) {
        return sql.row("Order", "SELECT * FROM sales_orders o WHERE id = :id AND kind = :kind AND " + Scope.orders("o") + " FOR UPDATE", "id", id, "kind", kind, me.params());
    }

    /** The order keeps the quoted prices, also when the price list or a scheme has changed since. */
    @PostMapping("/{id}/convert")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Long> convert(@PathVariable long id) {
        Scope.Me me = scope.me();
        Row q = lock(me, id, "QUOTE");
        if (!"OPEN".equals(q.str("status"))) throw new IllegalStateException("This quotation was already used or cancelled");
        if (q.day("validUntil").isBefore(LocalDate.now())) throw new IllegalStateException("This quotation expired on " + q.day("validUntil"));
        Row customer = scope.customer(me, q.id("customerId"));
        if (!"APPROVED".equals(customer.str("status"))) throw new IllegalStateException("This customer is not approved yet");
        List<Priced> lines = sql.rows("SELECT i.*, p.name FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = :id ORDER BY i.id", "id", id).stream()
                .map(i -> new Priced(i.id("productId"), i.str("name"), i.num("quantity"), i.dec("rate"), i.dec("manualDiscount"), i.dec("discountPercent"), i.dec("gstRate"), i.dec("taxable"), i.id("schemeId"), null)).toList();
        boolean approval = needsApproval(me, lines);
        long order = save(me.id(), false, new Order("ORDER", q.id("customerId"), null, q.id("leadId"), null, q.str("notes"), null), id, lines, approval ? "PENDING" : "APPROVED");
        sql.update("sales_orders", id, "status", "CONVERTED");
        if (q.id("leadId") != null) sql.run("UPDATE leads SET stage = 'WON', closed_at = COALESCE(closed_at, :now) WHERE id = :id", "now", LocalDateTime.now(), "id", q.id("leadId"));
        announce(me, order, approval, false);
        return Map.of("id", order);
    }

    // ---- deliver ----

    /**
     * Invoices what is in stock, first to expire first. What is missing stays open and can be delivered later.
     * Credit limit, licence and recall checks are those of every invoice.
     */
    @PostMapping("/{id}/fulfil")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Object> fulfil(@PathVariable long id, @RequestBody Fulfil f) {
        Scope.Me me = scope.me();
        if (!me.office()) throw new AccessDeniedException("office only");
        if (!modules.on("billing_enabled")) throw new IllegalStateException("The billing module is switched off");
        Row o = lock(me, id, "ORDER");
        if (o.id("supplierId") != null) throw new IllegalStateException("This order is delivered by the stockist");
        if (!"APPROVED".equals(o.str("status"))) throw new IllegalStateException("Only an approved order can be delivered");
        // Before the first plain read, so the credit limit is judged on current figures (see InvoiceService.create)
        sql.row("Customer", "SELECT id FROM customers WHERE id = :id FOR UPDATE", "id", o.id("customerId"));

        Map<Long, Integer> taken = new HashMap<>();
        List<InvoiceService.Line> lines = new ArrayList<>();
        List<Long> origin = new ArrayList<>();
        boolean complete = true;
        for (Row i : sql.rows("SELECT i.*, " + DELIVERED + " AS delivered FROM order_items i WHERE i.order_id = :id ORDER BY i.id", "id", id)) {
            int open = i.num("quantity") - i.num("delivered");
            for (Row b : sql.rows("SELECT id, quantity FROM stock_batches WHERE product_id = :p AND quantity > 0 AND blocked_reason IS NULL AND expiry_date >= :today AND (:w IS NULL OR warehouse_id = :w) ORDER BY expiry_date, id",
                    "p", i.id("productId"), "today", LocalDate.now(), "w", f.warehouseId())) {
                int quantity = Math.min(open, b.num("quantity") - taken.getOrDefault(b.id("id"), 0));
                if (quantity <= 0) continue;
                lines.add(new InvoiceService.Line(b.id("id"), quantity, i.dec("rate"), i.dec("discountPercent")));
                origin.add(i.id("id"));
                taken.merge(b.id("id"), quantity, Integer::sum);
                open -= quantity;
            }
            if (open > 0) complete = false;
        }
        if (lines.isEmpty()) throw new IllegalStateException(complete ? "This order is already delivered" : "Nothing of this order is in stock");
        long invoice = invoices.create(new InvoiceService.InvoiceRequest(o.id("customerId"), null, null, null, null, false, lines, null, "Order " + o.str("number")), me.email());
        sql.update("invoices", invoice, "order_id", id);
        List<Row> items = sql.rows("SELECT id FROM invoice_items WHERE invoice_id = :id ORDER BY id", "id", invoice); // same order as the lines
        for (int n = 0; n < items.size(); n++) sql.update("invoice_items", items.get(n).id("id"), "order_item_id", origin.get(n));
        notifier.tell(o.id("userId").equals(me.id()) ? null : o.id("userId"), "Order " + o.str("number") + (complete ? " was delivered" : " was partly delivered"), "/admin/orders/" + id);
        return Map.of("invoiceId", invoice, "complete", complete);
    }

    /** A secondary order: the stockist has supplied the shop. */
    @PostMapping("/{id}/supplied")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> supplied(@PathVariable long id) {
        Row o = lock(scope.me(), id, "ORDER");
        if (o.id("supplierId") == null) throw new IllegalStateException("Use 'Deliver and invoice' for this order");
        if (!"APPROVED".equals(o.str("status"))) throw new IllegalStateException("Only an approved order can be supplied");
        sql.update("sales_orders", id, "status", "SUPPLIED");
        return Map.of("message", "Saved");
    }

    /** Before the first delivery this cancels the order, afterwards it closes what is still open. */
    @PostMapping("/{id}/cancel")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> cancel(@PathVariable long id) {
        Scope.Me me = scope.me();
        Row o = sql.row("Order", "SELECT * FROM sales_orders o WHERE id = :id AND " + Scope.orders("o") + " FOR UPDATE", "id", id, me.params());
        if (!Set.of("OPEN", "PENDING", "APPROVED").contains(o.str("status"))) throw new IllegalStateException("This cannot be cancelled any more");
        boolean delivered = sql.exists("SELECT id FROM invoices WHERE order_id = :id AND status = 'ISSUED'", "id", id);
        if (delivered && !me.office()) throw new AccessDeniedException("office only");
        sql.update("sales_orders", id, "status", delivered ? "CLOSED" : "CANCELLED");
        return Map.of("message", "Saved");
    }
}
