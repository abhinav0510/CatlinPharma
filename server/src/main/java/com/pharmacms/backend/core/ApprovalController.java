package com.pharmacms.backend.core;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

/**
 * One inbox for everything that waits for a decision. Every table in here has user_id (who asked), status,
 * decided_by, decided_at and decision_note. Nobody decides on their own request.
 */
@RestController
@RequestMapping("/api/approvals")
public class ApprovalController {
    public record Decision(Boolean approve, String note) {}

    /** link = the page where the person who asked sees the result */
    private enum Kind {
        PLAN("tour_plans", "SUBMITTED", "Tour plan", "/admin/plan", "DATE_FORMAT(x.month, '%M %Y')",
                "(SELECT CONCAT(COUNT(*), ' entries on ', COUNT(DISTINCT e.day), ' days') FROM tour_plan_entries e WHERE e.plan_id = x.id)", "x.submitted_at"),
        DAY("day_reports", "SUBMITTED", "Day report", "/admin/field", "DATE_FORMAT(x.day, '%d %b %Y')",
                "CONCAT((SELECT COUNT(*) FROM visits v WHERE v.user_id = x.user_id AND v.day = x.day), ' visits, ', (SELECT COUNT(*) FROM visits v WHERE v.user_id = x.user_id AND v.day = x.day AND v.flags <> ''), ' with warnings. ', COALESCE(x.summary, ''))", "x.submitted_at"),
        LEAVE("leaves", "SUBMITTED", "Leave", "/admin/claims", "CONCAT(x.from_day, ' to ', x.to_day)", "CONCAT(x.kind, ': ', x.reason)", "x.created_at"),
        EXPENSE("expenses", "SUBMITTED", "Expense", "/admin/claims", "CONCAT('Rs. ', x.amount, ' on ', x.day)",
                "CONCAT_WS(' ', x.kind, x.from_place, x.to_place, IF(x.distance_km IS NULL, NULL, CONCAT(x.distance_km, ' km')), x.note, CONCAT('(', (SELECT COUNT(*) FROM documents d WHERE d.owner_type = 'EXPENSE' AND d.owner_id = x.id), ' receipts)'))", "x.created_at"),
        EXPENSE_FINANCE("expenses", "MANAGER_APPROVED", "Expense, finance check", "/admin/claims", "CONCAT('Rs. ', x.amount, ' on ', x.day)",
                "CONCAT_WS(' ', x.kind, x.from_place, x.to_place, x.note, CONCAT('- approved by ', x.manager_by))", "x.created_at"),
        CUSTOMER("customers", "PENDING", "New customer", "/admin/customers", "x.name",
                "CONCAT_WS(', ', x.type, x.city, CONCAT('GSTIN ', x.gstin), CONCAT('licence ', x.drug_license))", "x.created_at"),
        ORDER("sales_orders", "PENDING", "Order", "/admin/orders", "x.number",
                "CONCAT((SELECT c.name FROM customers c WHERE c.id = x.customer_id), ', Rs. ', x.taxable, ' before tax, highest manual discount ', (SELECT MAX(i.manual_discount) FROM order_items i WHERE i.order_id = x.id), '%')", "x.created_at"),
        SCHEME("schemes", "PENDING", "Scheme", "/admin/schemes", "x.name",
                "CONCAT(x.from_day, ' to ', x.to_day, '. ', IF(x.kind = 'PERCENT', CONCAT(x.discount_percent, '% from '), CONCAT(x.free_quantity, ' free with ')), x.min_quantity, ' packs. Tax note: ', x.tax_note)", "x.created_at"),
        MATERIAL("promo_materials", "SUBMITTED", "Promotional material", "/admin/promotion", "CONCAT(x.title, ' v', x.version)", "CONCAT('Claims based on: ', x.claim_reference)", "x.created_at"),
        SAMPLE("sample_requests", "PENDING", "Samples", "/admin/samples", "CONCAT(x.quantity, ' x ', (SELECT p.name FROM products p WHERE p.id = x.product_id))", "x.purpose", "x.created_at");

        final String table, waiting, label, link, title, detail, at;

        Kind(String table, String waiting, String label, String link, String title, String detail, String at) {
            this.table = table;
            this.waiting = waiting;
            this.label = label;
            this.link = link;
            this.title = title;
            this.detail = detail;
            this.at = at;
        }

        boolean mayDecide(Scope.Me me, Long asker) {
            if (asker != null && asker == me.id()) return false;
            return switch (this) {
                case PLAN, DAY, LEAVE, EXPENSE, SAMPLE -> me.leads(asker);
                case ORDER -> me.leads(asker) || me.office();
                case EXPENSE_FINANCE, CUSTOMER, SCHEME -> me.office();
                case MATERIAL -> me.admin() || me.quality();
            };
        }
    }

    private final Sql sql;
    private final Scope scope;
    private final Notifier notifier;
    private final WebhookService webhooks;

    public ApprovalController(Sql sql, Scope scope, Notifier notifier, WebhookService webhooks) {
        this.sql = sql;
        this.scope = scope;
        this.notifier = notifier;
        this.webhooks = webhooks;
    }

    @GetMapping
    public List<Row> list() {
        Scope.Me me = scope.me();
        List<Row> all = new ArrayList<>();
        for (Kind k : Kind.values()) {
            for (Row r : sql.rows("SELECT x.id, x.user_id, u.name AS who, " + k.title + " AS title, " + k.detail + " AS detail, " + k.at + " AS at FROM " + k.table
                    + " x LEFT JOIN users u ON u.id = x.user_id WHERE x.status = :s ORDER BY x.id LIMIT 300", "s", k.waiting)) {
                if (!k.mayDecide(me, r.id("userId"))) continue;
                r.put("kind", k.name());
                r.put("label", k.label);
                r.put("link", k.link);
                all.add(r);
            }
        }
        all.sort(Comparator.comparing(r -> r.time("at")));
        return all;
    }

    @PostMapping("/{kind}/{id}")
    @Transactional
    public Map<String, String> decide(@PathVariable String kind, @PathVariable long id, @RequestBody Decision d) {
        Kind k = Arrays.stream(Kind.values()).filter(x -> x.name().equals(kind)).findFirst().orElseThrow(() -> new NoSuchElementException("Not found"));
        Scope.Me me = scope.me();
        Row r = sql.row(k.label, "SELECT * FROM " + k.table + " WHERE id = :id FOR UPDATE", "id", id);
        Long asker = r.id("userId");
        if (!k.waiting.equals(r.str("status"))) throw new IllegalStateException("This has already been decided");
        if (asker != null && asker == me.id()) throw new IllegalStateException("You cannot decide on your own request");
        if (!k.mayDecide(me, asker)) throw new NoSuchElementException(k.label + " not found");
        boolean yes = Boolean.TRUE.equals(Sql.need(d.approve(), "Decision"));
        String note = sql.text(d.note());
        if (!yes && note == null) throw new IllegalArgumentException("Enter the reason");
        if (yes) before(k, r);
        String status = !yes ? "REJECTED" : k == Kind.EXPENSE ? "MANAGER_APPROVED" : "APPROVED";
        sql.update(k.table, id, "status", status, "decided_by", me.email(), "decided_at", LocalDateTime.now(), "decision_note", note);
        if (yes) after(k, r, me);
        notifier.tell(asker, k.label + " " + (yes ? "approved" : "rejected: " + note), k.link);
        return Map.of("message", "Saved");
    }

    private void before(Kind k, Row r) {
        if (k == Kind.MATERIAL && !sql.exists("SELECT id FROM documents WHERE owner_type = 'MATERIAL' AND owner_id = :id", "id", r.id("id"))) throw new IllegalStateException("There is no file to approve");
        if (k == Kind.CUSTOMER && !"CLINIC".equals(r.str("type")) && r.str("drugLicense") == null) {
            throw new IllegalStateException("Enter the drug licence number on the Customers page before you approve");
        }
    }

    private void after(Kind k, Row r, Scope.Me me) {
        switch (k) {
            case EXPENSE -> {
                sql.update("expenses", r.id("id"), "manager_by", me.email());
                notifier.tellRole("ROLE_BILLING", me.id(), "An expense claim waits for the finance check", "/admin/approvals");
            }
            // A new version takes the old one out of use in the same moment
            case MATERIAL -> {
                if (r.id("replacesId") != null) sql.update("promo_materials", r.id("replacesId"), "status", "WITHDRAWN");
            }
            case DAY -> learnLocations(r);
            case CUSTOMER -> webhooks.send("customer.approved", Map.of("id", r.id("id"), "name", r.str("name"), "type", r.str("type")));
            case ORDER -> webhooks.send("order.approved", Map.of("id", r.id("id"), "number", r.str("number"), "taxable", r.dec("taxable")));
            default -> { }
        }
    }

    /** The first visit that a manager accepts gives a doctor or shop its place on the map; later visits are compared with it. */
    private void learnLocations(Row report) {
        for (String[] t : new String[][]{{"doctors", "doctor_id"}, {"customers", "customer_id"}}) {
            sql.run("UPDATE " + t[0] + " x JOIN visits v ON v." + t[1] + " = x.id SET x.latitude = v.in_lat, x.longitude = v.in_lng"
                    + " WHERE v.user_id = :u AND v.day = :d AND x.latitude IS NULL AND v.in_lat IS NOT NULL AND v.in_accuracy <= 100", "u", report.id("userId"), "d", report.day("day"));
        }
    }
}
