package com.pharmacms.backend.promo;

import com.pharmacms.backend.billing.StockService;
import com.pharmacms.backend.core.Notifier;
import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Promotional material with versions and approval, campaigns, and free samples. There are no gifts or benefits on purpose (UCPMP 2024). */
@RestController
public class PromoController {
    public record Campaign(Long id, String name, String objective, LocalDate fromDay, LocalDate toDay) {}
    public record Material(String title, String kind, Long productId, Long campaignId, Long replacesId, String claimReference, LocalDate validUntil) {}
    public record SampleRequest(Long productId, Integer quantity, String purpose) {}
    public record Dispatch(Long batchId, String reference) {}
    public record Quantity(Integer quantity) {}
    private static final Set<String> KINDS = Set.of("VISUAL_AID", "BROCHURE", "CATALOGUE", "PRESENTATION", "LEAVE_BEHIND");

    private final Sql sql;
    private final Scope scope;
    private final StockService stock;
    private final Notifier notifier;
    private final SampleRules rules;

    public PromoController(Sql sql, Scope scope, StockService stock, Notifier notifier, SampleRules rules) {
        this.sql = sql;
        this.scope = scope;
        this.stock = stock;
        this.notifier = notifier;
        this.rules = rules;
    }

    @GetMapping("/api/promo")
    public Map<String, Object> overview() {
        Scope.Me me = scope.me();
        return Map.of("campaigns", sql.rows("""
                        SELECT c.*, (SELECT COUNT(*) FROM visit_products vp JOIN promo_materials m ON m.id = vp.material_id WHERE m.campaign_id = c.id) AS shown,
                          (SELECT COUNT(DISTINCT v.doctor_id) FROM visit_products vp JOIN promo_materials m ON m.id = vp.material_id JOIN visits v ON v.id = vp.visit_id WHERE m.campaign_id = c.id) AS doctors
                        FROM campaigns c ORDER BY c.from_day DESC"""),
                "products", sql.rows("SELECT id, name FROM products ORDER BY name"),
                // Representatives only see what they may show
                "materials", sql.rows("""
                        SELECT m.*, u.name AS who, p.name AS product, c.name AS campaign, (SELECT MAX(d.id) FROM documents d WHERE d.owner_type = 'MATERIAL' AND d.owner_id = m.id) AS document_id,
                          (SELECT COUNT(*) FROM visit_products vp WHERE vp.material_id = m.id) AS shown
                        FROM promo_materials m JOIN users u ON u.id = m.user_id JOIN products p ON p.id = m.product_id LEFT JOIN campaigns c ON c.id = m.campaign_id
                        WHERE (:full OR m.user_id = :me OR (m.status = 'APPROVED' AND m.valid_until >= :today)) ORDER BY m.id DESC LIMIT 500""",
                        "full", me.admin() || me.quality(), "me", me.id(), "today", LocalDate.now()));
    }

    @PostMapping("/api/promo/campaigns")
    public Map<String, String> saveCampaign(@RequestBody Campaign c) {
        requireAuthor(scope.me());
        if (Sql.need(c.toDay(), "Last day").isBefore(Sql.need(c.fromDay(), "First day"))) throw new IllegalArgumentException("The last day is before the first");
        Object[] values = {"name", sql.need(c.name(), "Name"), "objective", sql.text(c.objective()), "from_day", c.fromDay(), "to_day", c.toDay()};
        if (c.id() == null) sql.insert("campaigns", values);
        else sql.update("campaigns", c.id(), values);
        return Map.of("message", "Saved");
    }

    private void requireAuthor(Scope.Me me) {
        if (!me.admin() && !me.manager() && !me.quality()) throw new AccessDeniedException("authors only");
    }

    @PostMapping("/api/promo/materials")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Long> createMaterial(@RequestBody Material m) {
        Scope.Me me = scope.me();
        requireAuthor(me);
        int version = 1;
        Long product = Sql.need(m.productId(), "Product");
        if (m.replacesId() != null) {
            Row old = sql.row("Material", "SELECT product_id, version FROM promo_materials WHERE id = :id", "id", m.replacesId());
            version = old.num("version") + 1;
            product = old.id("productId");
        }
        if (Sql.need(m.validUntil(), "Valid until").isBefore(LocalDate.now())) throw new IllegalArgumentException("The date is in the past");
        return Map.of("id", sql.insert("promo_materials", "user_id", me.id(), "title", sql.need(m.title(), "Title"), "kind", Sql.oneOf(m.kind(), KINDS, "kind"), "product_id", product, "campaign_id", m.campaignId(),
                "version", version, "replaces_id", m.replacesId(), "claim_reference", sql.need(m.claimReference(), "Source of the claims (approved product information)"), "valid_until", m.validUntil(), "created_at", LocalDateTime.now()));
    }

    @PostMapping("/api/promo/materials/{id}/submit")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> submitMaterial(@PathVariable long id) {
        Scope.Me me = scope.me();
        Row m = sql.row("Material", "SELECT * FROM promo_materials WHERE id = :id AND user_id = :u FOR UPDATE", "id", id, "u", me.id());
        if (!Set.of("DRAFT", "REJECTED").contains(m.str("status"))) throw new IllegalStateException("This material was already submitted");
        if (!sql.exists("SELECT id FROM documents WHERE owner_type = 'MATERIAL' AND owner_id = :id", "id", id)) throw new IllegalStateException("Add the file first");
        sql.update("promo_materials", id, "status", "SUBMITTED");
        notifier.tellRole("ROLE_QUALITY", me.id(), "Promotional material to check: " + m.str("title"), "/admin/approvals");
        return Map.of("message", "Sent");
    }

    @PostMapping("/api/promo/materials/{id}/withdraw")
    public Map<String, String> withdrawMaterial(@PathVariable long id) {
        Scope.Me me = scope.me();
        if (!me.admin() && !me.quality()) throw new AccessDeniedException("quality only");
        if (sql.run("UPDATE promo_materials SET status = 'WITHDRAWN' WHERE id = :id AND status = 'APPROVED'", "id", id) == 0) throw new IllegalStateException("Only approved material can be withdrawn");
        return Map.of("message", "Withdrawn");
    }

    // ---- samples: requested > approved > dispatched > received > given to doctors or returned ----

    @GetMapping("/api/samples")
    public Map<String, Object> samples() {
        Scope.Me me = scope.me();
        Map<String, Object> all = new LinkedHashMap<>();
        all.put("me", me.id());
        all.put("office", me.office());
        all.put("requests", sql.rows("SELECT r.*, u.name AS who, p.name AS product, b.batch_number, " + SampleRules.LEFT + " AS remaining FROM sample_requests r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id LEFT JOIN stock_batches b ON b.id = r.batch_id WHERE "
                + Scope.orders("r") + " ORDER BY r.id DESC LIMIT 500", me.params()));
        all.put("products", sql.rows("SELECT id, name FROM products WHERE is_active AND sample_allowed ORDER BY name"));
        all.put("mine", rules.balances(me.id()));
        if (me.office()) {
            all.put("batches", sql.rows("SELECT b.id, b.product_id, b.batch_number, b.expiry_date, b.quantity, w.name AS warehouse FROM stock_batches b JOIN warehouses w ON w.id = b.warehouse_id JOIN products p ON p.id = b.product_id WHERE p.sample_allowed AND b.quantity > 0 AND b.blocked_reason IS NULL AND b.expiry_date >= :today ORDER BY b.expiry_date", "today", LocalDate.now()));
            all.put("compliance", compliance());
        }
        return all;
    }

    /** Value of the samples given this financial year, at the stockist price, against 2% of the sales of the year. */
    private Map<String, Object> compliance() {
        LocalDate today = LocalDate.now();
        LocalDate start = LocalDate.of(today.getMonthValue() >= 4 ? today.getYear() : today.getYear() - 1, 4, 1);
        BigDecimal value = sql.value(BigDecimal.class, "SELECT COALESCE(SUM(s.quantity * COALESCE(b.stockist_price, p.pts, b.trade_price, b.purchase_price)), 0) FROM sample_distributions s JOIN sample_requests r ON r.id = s.request_id JOIN stock_batches b ON b.id = r.batch_id JOIN products p ON p.id = r.product_id WHERE s.day >= :d", "d", start);
        BigDecimal sales = sql.value(BigDecimal.class, "SELECT (SELECT COALESCE(SUM(taxable), 0) FROM invoices WHERE status = 'ISSUED' AND created_at >= :d) - (SELECT COALESCE(SUM(taxable), 0) FROM credit_notes WHERE created_at >= :d)", "d", start.atStartOfDay());
        BigDecimal limit = sales.multiply(new BigDecimal("0.02"));
        return Map.of("since", start, "value", value, "sales", sales, "limit", limit, "exceeded", value.compareTo(limit) > 0,
                "register", sql.rows("SELECT s.id, s.day, p.name AS product, b.batch_number, d.name AS doctor, d.registration_number, d.address, s.quantity, u.name AS given_by FROM sample_distributions s JOIN sample_requests r ON r.id = s.request_id JOIN stock_batches b ON b.id = r.batch_id"
                        + " JOIN products p ON p.id = r.product_id JOIN doctors d ON d.id = s.doctor_id JOIN users u ON u.id = r.user_id WHERE s.day >= :d ORDER BY s.day, s.id", "d", start));
    }

    @PostMapping("/api/samples")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> request(@RequestBody SampleRequest r) {
        Scope.Me me = scope.me();
        if (r.quantity() == null || r.quantity() <= 0 || r.quantity() > 10_000) throw new IllegalArgumentException("Enter the number of packs");
        Row p = sql.row("Product", "SELECT name, sample_allowed FROM products WHERE id = :id", "id", Sql.need(r.productId(), "Product"));
        if (!p.yes("sampleAllowed")) throw new IllegalStateException(p.str("name") + " is not released for samples");
        sql.insert("sample_requests", "user_id", me.id(), "product_id", r.productId(), "quantity", r.quantity(), "purpose", sql.need(r.purpose(), "Purpose"), "status", "PENDING", "created_at", LocalDateTime.now());
        notifier.tellSuperior(me.id(), me.name() + " asks for " + r.quantity() + " samples of " + p.str("name"), "/admin/approvals");
        return Map.of("message", "Sent");
    }

    /** From one batch, so a recall finds the doctors who received it. */
    @PostMapping("/api/samples/{id}/dispatch")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> dispatch(@PathVariable long id, @RequestBody Dispatch d) {
        Scope.Me me = scope.me();
        if (!me.office()) throw new AccessDeniedException("office only");
        Row r = sql.row("Request", "SELECT r.*, p.sample_allowed FROM sample_requests r JOIN products p ON p.id = r.product_id WHERE r.id = :id FOR UPDATE", "id", id);
        if (!"APPROVED".equals(r.str("status"))) throw new IllegalStateException("This request is not approved, or already sent");
        if (!r.yes("sampleAllowed")) throw new IllegalStateException("This product is no longer released for samples");
        Row b = sql.row("Batch", "SELECT * FROM stock_batches WHERE id = :b AND product_id = :p FOR UPDATE", "b", Sql.need(d.batchId(), "Batch"), "p", r.id("productId"));
        if (b.str("blockedReason") != null || b.day("expiryDate").isBefore(LocalDate.now())) throw new IllegalStateException("This batch is blocked or expired");
        stock.move(d.batchId(), -r.num("quantity"), "SAMPLE", null, "Sample request " + id, null, me.email());
        sql.update("sample_requests", id, "status", "DISPATCHED", "batch_id", d.batchId(), "dispatched_by", me.email(), "dispatched_at", LocalDateTime.now(), "dispatch_reference", sql.text(d.reference()));
        notifier.tell(r.id("userId"), "Samples are on the way to you. Confirm when they arrive.", "/admin/samples");
        return Map.of("message", "Sent");
    }

    @PostMapping("/api/samples/{id}/received")
    public Map<String, String> received(@PathVariable long id) {
        if (sql.run("UPDATE sample_requests SET status = 'RECEIVED', received_at = :now WHERE id = :id AND user_id = :u AND status = 'DISPATCHED'", "now", LocalDateTime.now(), "id", id, "u", scope.me().id()) == 0) {
            throw new IllegalStateException("Only the person the samples were sent to can confirm them, once");
        }
        return Map.of("message", "Saved");
    }

    /** Unused samples are taken out of the bag. They do not go back on sale: nobody knows how they were stored. */
    @PostMapping("/api/samples/{id}/return")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> giveBack(@PathVariable long id, @RequestBody Quantity q) {
        Scope.Me me = scope.me();
        if (!me.office()) throw new AccessDeniedException("office only");
        sql.row("Request", "SELECT id FROM sample_requests WHERE id = :id AND status = 'RECEIVED' FOR UPDATE", "id", id);
        int left = sql.value(Integer.class, "SELECT " + SampleRules.LEFT + " FROM sample_requests r WHERE r.id = :id", "id", id);
        if (q.quantity() == null || q.quantity() <= 0 || q.quantity() > left) throw new IllegalArgumentException("Only " + left + " packs can be returned");
        sql.run("UPDATE sample_requests SET returned_quantity = returned_quantity + :q WHERE id = :id", "q", q.quantity(), "id", id);
        return Map.of("message", "Saved");
    }
}
