package com.pharmacms.backend.crm;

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
import java.util.*;
import java.util.stream.Stream;

/** The history of a doctor or customer, follow-ups, leads, and money to collect. */
@RestController
@RequestMapping("/api/crm")
public class CrmController {
    public record Note(Long doctorId, Long customerId, Long leadId, String kind, String note, LocalDate followUpOn) {}
    public record Lead(String company, String contactPerson, String phone, String email, String city, String interest, String source, String stage,
                       BigDecimal expectedValue, LocalDate expectedOn, String lostReason, Long inquiryId, Long userId) {}
    private static final Set<String> KINDS = Set.of("CALL", "MEETING", "WHATSAPP", "EMAIL", "NOTE", "PAYMENT_REMINDER");
    private static final Set<String> STAGES = Set.of("NEW", "QUALIFIED", "QUOTED", "WON", "LOST");

    private final Sql sql;
    private final Scope scope;
    private final Notifier notifier;

    public CrmController(Sql sql, Scope scope, Notifier notifier) {
        this.sql = sql;
        this.scope = scope;
        this.notifier = notifier;
    }

    @GetMapping("/doctors/{id}")
    public Map<String, Object> doctor(@PathVariable long id) {
        Map<String, Object> all = new LinkedHashMap<>();
        all.put("doctor", scope.doctor(scope.me(), id));
        all.put("links", sql.rows("SELECT c.id, c.name, c.type, c.phone, l.relation FROM doctor_links l JOIN customers c ON c.id = l.customer_id WHERE l.doctor_id = :id ORDER BY c.name", "id", id));
        all.put("timeline", timeline("doctor_id", id));
        all.put("samples", sql.rows("""
                SELECT s.id, s.day, p.name AS product, b.batch_number, s.quantity FROM sample_distributions s JOIN sample_requests r ON r.id = s.request_id
                JOIN products p ON p.id = r.product_id JOIN stock_batches b ON b.id = r.batch_id WHERE s.doctor_id = :id ORDER BY s.id DESC LIMIT 50""", "id", id));
        return all;
    }

    @GetMapping("/customers/{id}")
    public Map<String, Object> customer(@PathVariable long id) {
        Map<String, Object> all = new LinkedHashMap<>();
        all.put("customer", scope.customer(scope.me(), id));
        all.put("supplier", sql.find("SELECT s.id, s.name, s.phone FROM customers c JOIN customers s ON s.id = c.supplied_by_id WHERE c.id = :id", "id", id).orElse(null));
        all.put("supplies", sql.rows("SELECT id, name, type, phone FROM customers WHERE supplied_by_id = :id ORDER BY name LIMIT 200", "id", id));
        all.put("doctors", sql.rows("SELECT d.id, d.name, d.speciality, l.relation FROM doctor_links l JOIN doctors d ON d.id = l.doctor_id WHERE l.customer_id = :id ORDER BY d.name", "id", id));
        all.put("timeline", timeline("customer_id", id));
        all.put("orders", sql.rows("SELECT id, number, kind, status, taxable, created_at FROM sales_orders WHERE customer_id = :id ORDER BY id DESC LIMIT 20", "id", id));
        all.put("invoices", sql.rows("SELECT id, number, status, total, total - returned - paid AS due, created_at FROM invoices WHERE customer_id = :id ORDER BY id DESC LIMIT 20", "id", id));
        all.put("due", sql.value(BigDecimal.class, "SELECT COALESCE(SUM(total - returned - paid), 0) FROM invoices WHERE customer_id = :id AND status = 'ISSUED'", "id", id));
        return all;
    }

    private List<Row> timeline(String column, long id) {
        return sql.rows("SELECT * FROM (SELECT CONCAT('i', i.id) AS id, i.kind, i.note, i.follow_up_on, i.done_at, i.created_at AS at, u.name AS who FROM interactions i JOIN users u ON u.id = i.user_id WHERE i." + column + " = :id"
                + " UNION ALL SELECT CONCAT('v', v.id), 'VISIT', COALESCE(v.notes, v.outcome, ''), NULL, NULL, v.check_in_at, u.name FROM visits v JOIN users u ON u.id = v.user_id WHERE v." + column + " = :id) x ORDER BY at DESC LIMIT 100", "id", id);
    }

    @PostMapping("/notes")
    public Map<String, Long> note(@RequestBody Note n) {
        Scope.Me me = scope.me();
        if (Stream.of(n.doctorId() != null, n.customerId() != null, n.leadId() != null).filter(b -> b).count() != 1) throw new IllegalArgumentException("Choose whom this is about");
        if (n.doctorId() != null) scope.doctor(me, n.doctorId());
        if (n.customerId() != null) scope.customer(me, n.customerId());
        if (n.leadId() != null) lead(me, n.leadId(), "");
        if (n.followUpOn() != null && n.followUpOn().isBefore(LocalDate.now())) throw new IllegalArgumentException("The follow-up date is in the past");
        return Map.of("id", sql.insert("interactions", "user_id", me.id(), "doctor_id", n.doctorId(), "customer_id", n.customerId(), "lead_id", n.leadId(), "kind", Sql.oneOf(n.kind(), KINDS, "type"),
                "note", sql.need(n.note(), "Note"), "follow_up_on", n.followUpOn(), "created_at", LocalDateTime.now()));
    }

    @GetMapping("/follow-ups")
    public List<Row> followUps(@RequestParam(required = false) Long userId) {
        return sql.rows("""
                SELECT i.id, i.kind, i.note, i.follow_up_on, i.doctor_id, i.customer_id, i.lead_id, COALESCE(d.name, c.name, l.company) AS name, COALESCE(d.phone, c.phone, l.phone) AS phone
                FROM interactions i LEFT JOIN doctors d ON d.id = i.doctor_id LEFT JOIN customers c ON c.id = i.customer_id LEFT JOIN leads l ON l.id = i.lead_id
                WHERE i.user_id = :id AND i.follow_up_on IS NOT NULL AND i.done_at IS NULL ORDER BY i.follow_up_on LIMIT 200""", "id", scope.person(scope.me(), userId));
    }

    @PostMapping("/follow-ups/{id}/done")
    public Map<String, String> done(@PathVariable long id) {
        int changed = sql.run("UPDATE interactions SET done_at = :now WHERE id = :id AND user_id = :me AND done_at IS NULL", "now", LocalDateTime.now(), "id", id, "me", scope.me().id());
        if (changed == 0) throw new NoSuchElementException("Open follow-up not found");
        return Map.of("message", "Done");
    }

    // ---- leads ----

    private Row lead(Scope.Me me, long id, String lock) {
        return sql.row("Lead", "SELECT * FROM leads l WHERE id = :id AND " + Scope.orders("l") + lock, "id", id, me.params());
    }

    @GetMapping("/leads")
    public List<Row> leads() {
        return sql.rows("SELECT l.*, u.name AS owner, (SELECT MIN(follow_up_on) FROM interactions i WHERE i.lead_id = l.id AND i.done_at IS NULL) AS next_follow_up FROM leads l JOIN users u ON u.id = l.user_id WHERE "
                + Scope.orders("l") + " AND (l.closed_at IS NULL OR l.closed_at > :since) ORDER BY l.id DESC LIMIT 500", "since", LocalDateTime.now().minusDays(180), scope.me().params());
    }

    @PostMapping("/leads")
    @Transactional
    public Map<String, Long> createLead(@RequestBody Lead l) {
        Scope.Me me = scope.me();
        if (l.inquiryId() != null && !me.admin()) throw new IllegalArgumentException("Only an administrator can turn an inquiry into a lead");
        long owner = scope.person(me, l.userId());
        long id = sql.insert("leads", "user_id", owner, "company", sql.need(l.company(), "Company"), "inquiry_id", l.inquiryId(), "created_at", LocalDateTime.now());
        saveLead(id, l, "NEW");
        if (owner != me.id()) notifier.tell(owner, "New lead: " + l.company(), "/admin/leads");
        return Map.of("id", id);
    }

    @PutMapping("/leads/{id}")
    @Transactional
    public Map<String, Long> updateLead(@PathVariable long id, @RequestBody Lead l) {
        Scope.Me me = scope.me();
        Row old = lead(me, id, " FOR UPDATE");
        saveLead(id, l, old.str("stage"));
        if (l.userId() != null && !l.userId().equals(old.id("userId"))) {
            sql.update("leads", id, "user_id", scope.person(me, l.userId()));
            notifier.tell(l.userId(), "Lead handed to you: " + l.company(), "/admin/leads");
        }
        return Map.of("id", id);
    }

    private void saveLead(long id, Lead l, String currentStage) {
        String stage = l.stage() == null ? currentStage : Sql.oneOf(l.stage(), STAGES, "stage");
        if (l.expectedValue() != null && l.expectedValue().signum() < 0) throw new IllegalArgumentException("The expected value cannot be negative");
        String lost = sql.text(l.lostReason());
        if (stage.equals("LOST") && lost == null) throw new IllegalArgumentException("Enter why the lead was lost");
        sql.update("leads", id, "company", sql.need(l.company(), "Company"), "contact_person", sql.text(l.contactPerson()), "phone", sql.text(l.phone()), "email", sql.text(l.email()), "city", sql.text(l.city()),
                "interest", sql.text(l.interest()), "source", sql.text(l.source()), "stage", stage, "expected_value", l.expectedValue(), "expected_on", l.expectedOn(), "lost_reason", lost);
        if (stage.equals("WON") || stage.equals("LOST")) sql.run("UPDATE leads SET closed_at = COALESCE(closed_at, :now) WHERE id = :id", "now", LocalDateTime.now(), "id", id);
        else sql.update("leads", id, "closed_at", null);
    }

    /** A won lead becomes a customer, which then goes through the normal approval. */
    @PostMapping("/leads/{id}/customer")
    @Transactional
    public Map<String, Long> leadToCustomer(@PathVariable long id, @RequestBody Map<String, String> body) {
        Scope.Me me = scope.me();
        Row l = lead(me, id, " FOR UPDATE");
        if (l.id("customerId") != null) throw new IllegalStateException("This lead already has a customer record");
        long customer = sql.insert("customers", "name", l.str("company"), "type", Sql.oneOf(body.get("type"), CustomerController.TRADE_TYPES, "customer type"), "contact_person", l.str("contactPerson"), "phone", l.str("phone"),
                "email", l.str("email"), "city", l.str("city"), "credit_limit", 0, "created_at", LocalDateTime.now(), "assigned_rep_id", l.id("userId"), "user_id", me.id(), "status", me.office() ? "APPROVED" : "PENDING");
        sql.update("leads", id, "customer_id", customer, "stage", "WON", "closed_at", LocalDateTime.now());
        if (!me.office()) notifier.tellRole("ROLE_BILLING", me.id(), "New customer to approve: " + l.str("company"), "/admin/approvals");
        return Map.of("id", customer);
    }

    // ---- payment follow-up ----

    @GetMapping("/receivables")
    public List<Row> receivables() {
        LocalDate today = LocalDate.now();
        String due = "i.total - i.returned - i.paid";
        return sql.rows("SELECT c.id, c.name, c.phone, c.credit_limit, COUNT(*) AS invoices, MIN(i.created_at) AS oldest, SUM(" + due + ") AS due,"
                + " COALESCE(SUM(" + due + ") FILTER (WHERE i.created_at < :d30), 0) AS over_30, COALESCE(SUM(" + due + ") FILTER (WHERE i.created_at < :d60), 0) AS over_60, COALESCE(SUM(" + due + ") FILTER (WHERE i.created_at < :d90), 0) AS over_90"
                + " FROM invoices i JOIN customers c ON c.id = i.customer_id WHERE i.status = 'ISSUED' AND " + due + " > 0 AND " + Scope.partner("c")
                + " GROUP BY c.id, c.name, c.phone, c.credit_limit ORDER BY due DESC LIMIT 500",
                "d30", today.minusDays(30).atStartOfDay(), "d60", today.minusDays(60).atStartOfDay(), "d90", today.minusDays(90).atStartOfDay(), scope.me().params());
    }
}
