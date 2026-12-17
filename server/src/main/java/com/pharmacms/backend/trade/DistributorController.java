package com.pharmacms.backend.trade;

import com.pharmacms.backend.billing.CustomerController;
import com.pharmacms.backend.core.Notifier;
import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Trade schemes, and the monthly stock and sales statements of stockists. */
@RestController
public class DistributorController {
    public record Scheme(String name, String kind, Long productId, Integer minQuantity, BigDecimal discountPercent, Integer freeQuantity, Long freeProductId,
                         List<String> customerTypes, LocalDate fromDay, LocalDate toDay, String taxNote) {}
    public record StatementLine(Long productId, Integer opening, Integer received, Integer sold, Integer closing) {}
    public record Statement(Long customerId, YearMonth month, List<StatementLine> lines) {}

    private final Sql sql;
    private final Scope scope;
    private final Notifier notifier;

    public DistributorController(Sql sql, Scope scope, Notifier notifier) {
        this.sql = sql;
        this.scope = scope;
        this.notifier = notifier;
    }

    // ---- schemes ----

    @GetMapping("/api/schemes")
    public List<Row> schemes() {
        Scope.Me me = scope.me();
        return sql.rows("""
                SELECT s.*, u.name AS who, p.name AS product, f.name AS free_product,
                  (SELECT COUNT(DISTINCT i.order_id) FROM order_items i JOIN sales_orders o ON o.id = i.order_id WHERE i.scheme_id = s.id AND o.kind = 'ORDER' AND o.status NOT IN ('PENDING', 'REJECTED', 'CANCELLED')) AS orders,
                  (SELECT COALESCE(SUM(i.taxable), 0) FROM order_items i JOIN sales_orders o ON o.id = i.order_id WHERE i.scheme_id = s.id AND o.kind = 'ORDER' AND o.status NOT IN ('PENDING', 'REJECTED', 'CANCELLED')) AS order_value,
                  (SELECT COALESCE(SUM(i.quantity * i.rate * (100 - i.manual_discount) / 100 - i.taxable), 0) FROM order_items i JOIN sales_orders o ON o.id = i.order_id WHERE i.scheme_id = s.id AND o.kind = 'ORDER' AND o.status NOT IN ('PENDING', 'REJECTED', 'CANCELLED')) AS cost
                FROM schemes s JOIN users u ON u.id = s.user_id LEFT JOIN products p ON p.id = s.product_id LEFT JOIN products f ON f.id = s.free_product_id
                WHERE (:full OR s.status = 'APPROVED') ORDER BY s.id DESC LIMIT 300""", "full", me.office() || me.manager());
    }

    /** A scheme is for the trade only and starts after somebody else has checked its cost and tax treatment. */
    @PostMapping("/api/schemes")
    @Transactional
    public Map<String, String> create(@RequestBody Scheme s) {
        Scope.Me me = scope.me();
        boolean percent = "PERCENT".equals(Sql.oneOf(s.kind(), Set.of("PERCENT", "FREE_GOODS"), "kind"));
        if (s.minQuantity() == null || s.minQuantity() < 1) throw new IllegalArgumentException("Enter the minimum quantity");
        if (percent && (s.discountPercent() == null || s.discountPercent().signum() <= 0 || s.discountPercent().compareTo(BigDecimal.valueOf(90)) > 0)) throw new IllegalArgumentException("The discount must be between 0 and 90");
        if (!percent && (s.freeQuantity() == null || s.freeQuantity() < 1)) throw new IllegalArgumentException("Enter how many packs are free");
        if (s.customerTypes() == null || s.customerTypes().isEmpty() || !CustomerController.TRADE_TYPES.containsAll(s.customerTypes())) throw new IllegalArgumentException("Choose who may use the scheme");
        if (Sql.need(s.toDay(), "Last day").isBefore(Sql.need(s.fromDay(), "First day"))) throw new IllegalArgumentException("The last day is before the first");
        String name = sql.need(s.name(), "Name");
        sql.insert("schemes", "user_id", me.id(), "name", name, "kind", s.kind(), "product_id", s.productId(), "min_quantity", s.minQuantity(), "discount_percent", percent ? s.discountPercent() : null,
                "free_quantity", percent ? null : s.freeQuantity(), "free_product_id", percent ? null : s.freeProductId(), "customer_types", String.join(",", s.customerTypes()), "from_day", s.fromDay(), "to_day", s.toDay(),
                "tax_note", sql.need(s.taxNote(), "Tax treatment"), "status", "PENDING", "created_at", LocalDateTime.now());
        notifier.tellRole("ROLE_BILLING", me.id(), "Scheme to check: " + name, "/admin/approvals");
        notifier.tellRole("ROLE_ADMIN", me.id(), "Scheme to check: " + name, "/admin/approvals");
        return Map.of("message", "Sent");
    }

    @PostMapping("/api/schemes/{id}/stop")
    public Map<String, String> stop(@PathVariable long id) {
        if (!scope.me().office()) throw new org.springframework.security.access.AccessDeniedException("office only");
        if (sql.run("UPDATE schemes SET status = 'STOPPED' WHERE id = :id AND status = 'APPROVED'", "id", id) == 0) throw new IllegalStateException("Only a running scheme can be stopped");
        return Map.of("message", "Stopped");
    }

    // ---- stockists ----

    @GetMapping("/api/distributors")
    public List<Row> distributors(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return sql.rows("""
                SELECT c.id, c.name, c.type, c.city, c.phone, c.status, c.credit_limit, c.drug_license, c.license_expiry, t.name AS territory, r.name AS rep,
                  COALESCE(sales.taxable, 0) - COALESCE(refunds.taxable, 0) AS primary_sales, COALESCE(reported.value, 0) AS secondary_sales,
                  (SELECT COALESCE(SUM(i.total - i.returned - i.paid), 0) FROM invoices i WHERE i.customer_id = c.id AND i.status = 'ISSUED') AS due,
                  (SELECT MAX(o.created_at) FROM sales_orders o WHERE o.customer_id = c.id AND o.kind = 'ORDER') AS last_order,
                  (SELECT MAX(s.month) FROM stockist_statements s WHERE s.customer_id = c.id) AS last_statement,
                  (SELECT SUM(s.closing * s.rate) FROM stockist_statements s WHERE s.customer_id = c.id AND s.month = (SELECT MAX(x.month) FROM stockist_statements x WHERE x.customer_id = c.id)) AS reported_stock
                FROM customers c LEFT JOIN org_units t ON t.id = c.territory_id LEFT JOIN users r ON r.id = c.assigned_rep_id
                  LEFT JOIN (SELECT i.customer_id, SUM(i.taxable) AS taxable FROM invoices i WHERE i.status = 'ISSUED' AND i.created_at >= :start AND i.created_at < :end GROUP BY i.customer_id) sales ON sales.customer_id = c.id
                  LEFT JOIN (SELECT i.customer_id, SUM(n.taxable) AS taxable FROM credit_notes n JOIN invoices i ON i.id = n.invoice_id WHERE n.created_at >= :start AND n.created_at < :end GROUP BY i.customer_id) refunds ON refunds.customer_id = c.id
                  LEFT JOIN (SELECT s.customer_id, SUM(s.sold * s.rate) AS value FROM stockist_statements s WHERE s.month BETWEEN :first AND :to GROUP BY s.customer_id) reported ON reported.customer_id = c.id
                WHERE c.is_active AND c.type IN (:types) AND\s""" + Scope.partner("c") + " ORDER BY c.name",
                "start", from.atStartOfDay(), "end", to.plusDays(1).atStartOfDay(), "first", from.withDayOfMonth(1), "to", to, "types", CustomerController.STOCKISTS, scope.me().params());
    }

    @GetMapping("/api/distributors/{id}/statements/{month}")
    public List<Row> statement(@PathVariable long id, @PathVariable YearMonth month) {
        scope.customer(scope.me(), id);
        LocalDate first = month.atDay(1);
        // The closing stock of the month before is offered as opening, our invoices as received
        return sql.rows("""
                SELECT p.id, p.name, COALESCE(s.opening, b.closing) AS opening, s.received, s.sold, s.closing, s.reported_by, s.reported_at,
                  (SELECT SUM(i.quantity - i.returned_quantity) FROM invoice_items i JOIN invoices v ON v.id = i.invoice_id JOIN stock_batches sb ON sb.id = i.batch_id WHERE sb.product_id = p.id AND v.customer_id = :c AND v.status = 'ISSUED' AND v.created_at >= :start AND v.created_at < :end) AS invoiced
                FROM products p LEFT JOIN stockist_statements s ON s.product_id = p.id AND s.customer_id = :c AND s.month = :m LEFT JOIN stockist_statements b ON b.product_id = p.id AND b.customer_id = :c AND b.month = :before
                WHERE p.is_active OR s.id IS NOT NULL ORDER BY p.name""", "c", id, "m", first, "before", first.minusMonths(1), "start", first.atStartOfDay(), "end", first.plusMonths(1).atStartOfDay());
    }

    /** Replaces the statement of the month. The figures are the stockist's, and are always shown as reported. */
    @PutMapping("/api/distributors/statements")
    @Transactional
    public Map<String, Object> saveStatement(@RequestBody Statement s) {
        Scope.Me me = scope.me();
        Row c = scope.customer(me, Sql.need(s.customerId(), "Stockist"));
        if (!CustomerController.STOCKISTS.contains(c.str("type"))) throw new IllegalArgumentException("Only stockists send statements");
        LocalDate month = Sql.need(s.month(), "Month").atDay(1);
        if (month.isAfter(LocalDate.now())) throw new IllegalArgumentException("The month is in the future");
        if (s.lines() == null || s.lines().isEmpty()) throw new IllegalArgumentException("Enter at least one product");
        sql.run("DELETE FROM stockist_statements WHERE customer_id = :c AND month = :m", "c", s.customerId(), "m", month);
        int differences = 0;
        for (StatementLine l : s.lines()) {
            Row p = sql.row("Product", "SELECT name, COALESCE(ptr, mrp) AS rate FROM products WHERE id = :id", "id", Sql.need(l.productId(), "Product"));
            for (Integer n : new Integer[]{l.opening(), l.received(), l.sold(), l.closing()}) if (n == null || n < 0 || n > 100_000_000) throw new IllegalArgumentException("Enter opening, received, sold and closing of " + p.str("name"));
            if (p.dec("rate") == null) throw new IllegalStateException("Enter the retailer price of " + p.str("name") + " in Stock first");
            if (l.opening() + l.received() - l.sold() != l.closing()) differences++;
            sql.insert("stockist_statements", "customer_id", s.customerId(), "month", month, "product_id", l.productId(), "opening", l.opening(), "received", l.received(), "sold", l.sold(), "closing", l.closing(), "rate", p.dec("rate"),
                    "rep_id", c.id("assignedRepId"), "territory_id", c.id("territoryId"), "reported_by", me.email(), "reported_at", LocalDateTime.now());
        }
        return Map.of("message", "Saved", "differences", differences);
    }
}
