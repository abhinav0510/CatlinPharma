package com.pharmacms.backend.field;

import com.pharmacms.backend.core.Notifier;
import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

/** Tour plans and beats, the chemist audit (RCPA), and leave and expense claims. */
@RestController
public class PlanController {
    public record Stop(Long doctorId, Long customerId) {}
    public record Beat(Long id, String name, List<Stop> stops) {}
    public record Entry(LocalDate day, String activity, Long doctorId, Long customerId, String note) {}
    public record RcpaItem(Long productId, String brand, String company, Integer quantity, BigDecimal value) {}
    public record Rcpa(LocalDate day, Long customerId, Long doctorId, String feedback, String demand, List<RcpaItem> items) {}
    public record Leave(String kind, LocalDate fromDay, LocalDate toDay, String reason) {}
    public record Expense(LocalDate day, String kind, String fromPlace, String toPlace, BigDecimal distanceKm, BigDecimal amount, String note) {}
    public record Paid(String reference) {}
    private static final Set<String> ACTIVITIES = Set.of("VISIT", "MEETING", "TRAINING", "TRAVEL", "OFFICE", "HOLIDAY");
    private static final Set<String> LEAVES = Set.of("CASUAL", "SICK", "EARNED", "UNPAID");
    /** On purpose without gifts, hospitality or anything else for doctors (UCPMP 2024). */
    private static final Set<String> EXPENSES = Set.of("TRAVEL", "PUBLIC_TRANSPORT", "DAILY_ALLOWANCE", "ACCOMMODATION", "COMMUNICATION", "OTHER");

    private final Sql sql;
    private final Scope scope;
    private final Notifier notifier;

    public PlanController(Sql sql, Scope scope, Notifier notifier) {
        this.sql = sql;
        this.scope = scope;
        this.notifier = notifier;
    }

    // ---- beats ----

    @GetMapping("/api/field/beats")
    public List<Row> beats() {
        List<Row> beats = sql.rows("SELECT id, name FROM beats WHERE user_id = :u ORDER BY name", "u", scope.me().id());
        beats.forEach(b -> b.put("stops", sql.rows("SELECT doctor_id, customer_id FROM beat_stops WHERE beat_id = :id ORDER BY id", "id", b.id("id"))));
        return beats;
    }

    @PostMapping("/api/field/beats")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> saveBeat(@RequestBody Beat b) {
        Scope.Me me = scope.me();
        String name = sql.need(b.name(), "Name");
        if (b.stops() == null || b.stops().isEmpty() || b.stops().size() > 100) throw new IllegalArgumentException("Choose 1 to 100 stops");
        long id;
        if (b.id() == null) {
            id = sql.insert("beats", "user_id", me.id(), "name", name);
        } else {
            id = sql.row("Beat", "SELECT id FROM beats WHERE id = :id AND user_id = :u", "id", b.id(), "u", me.id()).id("id");
            sql.update("beats", id, "name", name);
            sql.run("DELETE FROM beat_stops WHERE beat_id = :id", "id", id);
        }
        for (Stop s : b.stops()) {
            target(me, s.doctorId(), s.customerId());
            sql.insert("beat_stops", "beat_id", id, "doctor_id", s.doctorId(), "customer_id", s.customerId());
        }
        return Map.of("message", "Saved");
    }

    @DeleteMapping("/api/field/beats/{id}")
    public Map<String, String> deleteBeat(@PathVariable long id) {
        sql.run("DELETE FROM beats WHERE id = :id AND user_id = :u", "id", id, "u", scope.me().id());
        return Map.of("message", "Deleted");
    }

    private void target(Scope.Me me, Long doctorId, Long customerId) {
        if ((doctorId == null) == (customerId == null)) throw new IllegalArgumentException("Choose a doctor or a customer");
        if (doctorId != null) scope.doctor(me, doctorId);
        else scope.customer(me, customerId);
    }

    // ---- tour plan ----

    @GetMapping("/api/field/plans/{month}")
    public Map<String, Object> plan(@PathVariable YearMonth month, @RequestParam(required = false) Long userId) {
        long user = scope.person(scope.me(), userId);
        Optional<Row> plan = sql.find("SELECT * FROM tour_plans WHERE user_id = :u AND month = :m", "u", user, "m", month.atDay(1));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("plan", plan.orElse(null));
        result.put("entries", plan.isEmpty() ? List.of() : sql.rows("""
                SELECT e.*, COALESCE(d.name, c.name) AS name,
                  EXISTS(SELECT 1 FROM visits v WHERE v.user_id = :u AND v.day = e.day AND (v.doctor_id = e.doctor_id OR v.customer_id = e.customer_id)) AS visited
                FROM tour_plan_entries e LEFT JOIN doctors d ON d.id = e.doctor_id LEFT JOIN customers c ON c.id = e.customer_id WHERE e.plan_id = :id ORDER BY e.day, e.id""", "id", plan.get().id("id"), "u", user));
        return result;
    }

    /** Replaces the whole month. */
    @PutMapping("/api/field/plans/{month}")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> savePlan(@PathVariable YearMonth month, @RequestBody List<Entry> entries) {
        Scope.Me me = scope.me();
        if (entries.size() > 1500) throw new IllegalArgumentException("A month can have 1500 entries at most");
        long id = editablePlan(me.id(), month);
        sql.run("DELETE FROM tour_plan_entries WHERE plan_id = :id", "id", id);
        Set<String> seen = new HashSet<>();
        for (Entry e : entries) {
            if (e.day() == null || !YearMonth.from(e.day()).equals(month)) throw new IllegalArgumentException("Every entry must be in " + month);
            boolean visit = "VISIT".equals(Sql.oneOf(e.activity(), ACTIVITIES, "activity"));
            if (visit) target(me, e.doctorId(), e.customerId());
            if (visit && !seen.add(e.day() + "/" + e.doctorId() + "/" + e.customerId())) throw new IllegalArgumentException("The same visit is planned twice on " + e.day());
            sql.insert("tour_plan_entries", "plan_id", id, "day", e.day(), "activity", e.activity(), "doctor_id", visit ? e.doctorId() : null, "customer_id", visit ? e.customerId() : null, "note", sql.text(e.note()));
        }
        return Map.of("message", "Saved");
    }

    private long editablePlan(long userId, YearMonth month) {
        sql.run("INSERT INTO tour_plans (user_id, month) VALUES (:u, :m) ON CONFLICT (user_id, month) DO NOTHING", "u", userId, "m", month.atDay(1));
        Row plan = sql.row("Plan", "SELECT id, status FROM tour_plans WHERE user_id = :u AND month = :m FOR UPDATE", "u", userId, "m", month.atDay(1));
        if (!Set.of("DRAFT", "REJECTED").contains(plan.str("status"))) throw new IllegalStateException("This plan was already sent. Your manager can open it again.");
        return plan.id("id");
    }

    @PostMapping("/api/field/plans/{month}/submit")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> submitPlan(@PathVariable YearMonth month) {
        Scope.Me me = scope.me();
        long id = editablePlan(me.id(), month);
        if (!sql.exists("SELECT id FROM tour_plan_entries WHERE plan_id = :id", "id", id)) throw new IllegalStateException("The plan is empty");
        sql.update("tour_plans", id, "status", "SUBMITTED", "submitted_at", LocalDateTime.now());
        notifier.tellSuperior(me.id(), "Tour plan of " + me.name() + " for " + month, "/admin/approvals");
        return Map.of("message", "Sent");
    }

    @PostMapping("/api/field/plans/{id}/reopen")
    public Map<String, String> reopenPlan(@PathVariable long id) {
        Row plan = sql.row("Plan", "SELECT user_id, status FROM tour_plans WHERE id = :id", "id", id);
        if (!scope.me().leads(plan.id("userId"))) throw new NoSuchElementException("Plan not found");
        sql.update("tour_plans", id, "status", "DRAFT");
        notifier.tell(plan.id("userId"), "Your tour plan is open for changes again", "/admin/plan");
        return Map.of("message", "Saved");
    }

    // ---- RCPA ----

    @PostMapping("/api/field/rcpa")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Long> saveRcpa(@RequestBody Rcpa r) {
        Scope.Me me = scope.me();
        Row chemist = scope.customer(me, Sql.need(r.customerId(), "Chemist"));
        if (!"PHARMACY".equals(chemist.str("type"))) throw new IllegalArgumentException("An audit is made at a pharmacy");
        if (r.doctorId() != null) scope.doctor(me, r.doctorId());
        LocalDate day = Sql.need(r.day(), "Day");
        if (day.isAfter(LocalDate.now())) throw new IllegalArgumentException("The day is in the future");
        if (r.items() == null || r.items().isEmpty()) throw new IllegalArgumentException("Add at least one product");
        long id = sql.insert("rcpa", "user_id", me.id(), "day", day, "customer_id", r.customerId(), "doctor_id", r.doctorId(), "feedback", sql.text(r.feedback()), "demand", sql.text(r.demand()), "created_at", LocalDateTime.now());
        for (RcpaItem i : r.items()) {
            if (i.quantity() == null || i.quantity() < 0) throw new IllegalArgumentException("Enter the quantity");
            sql.insert("rcpa_items", "rcpa_id", id, "product_id", Sql.need(i.productId(), "Product"), "brand", sql.need(i.brand(), "Brand"), "company", sql.text(i.company()), "quantity", i.quantity(), "value", i.value());
        }
        return Map.of("id", id);
    }

    /** Entries, and our share of what chemists sell per product and territory */
    @GetMapping("/api/field/rcpa")
    public Map<String, Object> rcpa(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        Object[] p = {"from", from, "to", to, scope.me().params()};
        String where = " WHERE r.day BETWEEN :from AND :to AND " + Scope.staff("r.user_id");
        String items = " FROM rcpa r JOIN rcpa_items i ON i.rcpa_id = r.id JOIN products pr ON pr.id = i.product_id JOIN customers c ON c.id = r.customer_id LEFT JOIN org_units t ON t.id = c.territory_id" + where;
        return Map.of("entries", sql.rows("SELECT r.id, r.day, u.name AS who, c.name AS chemist, d.name AS doctor, r.feedback, r.demand, (SELECT string_agg(CONCAT(i.brand, ' (' || i.company || ')', ': ', i.quantity), ', ' ORDER BY i.id) FROM rcpa_items i WHERE i.rcpa_id = r.id) AS items"
                        + " FROM rcpa r JOIN users u ON u.id = r.user_id JOIN customers c ON c.id = r.customer_id LEFT JOIN doctors d ON d.id = r.doctor_id" + where + " ORDER BY r.day DESC, r.id DESC LIMIT 500", p),
                "products", sql.rows("SELECT CONCAT(pr.id, '-', COALESCE(t.id, 0)) AS id, pr.name AS product, t.name AS territory, COALESCE(SUM(i.quantity) FILTER (WHERE i.company IS NULL), 0) AS ours, COALESCE(SUM(i.quantity) FILTER (WHERE i.company IS NOT NULL), 0) AS competitors" + items + " GROUP BY pr.id, pr.name, t.id, t.name ORDER BY pr.name, t.name", p),
                "competitors", sql.rows("SELECT CONCAT(i.brand, '/', i.company) AS id, i.brand, i.company, pr.name AS product, SUM(i.quantity) AS quantity, COUNT(DISTINCT r.customer_id) AS chemists" + items + " AND i.company IS NOT NULL GROUP BY i.brand, i.company, pr.name ORDER BY quantity DESC LIMIT 100", p));
    }

    // ---- leave and expenses ----

    @GetMapping("/api/claims")
    public Map<String, Object> claims(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        Scope.Me me = scope.me();
        Map<String, Object> p = new HashMap<>(me.params());
        p.put("from", from);
        p.put("to", to);
        return Map.of("me", me.id(), "finance", me.office(), "kmRate", new BigDecimal(sql.setting("crm_km_rate", "0")),
                "leaves", sql.rows("SELECT l.*, u.name AS who FROM leaves l JOIN users u ON u.id = l.user_id WHERE l.to_day >= :from AND l.from_day <= :to AND " + Scope.staff("l.user_id") + " ORDER BY l.from_day DESC LIMIT 1000", p),
                "expenses", sql.rows("SELECT e.*, u.name AS who, (SELECT COUNT(*) FROM documents d WHERE d.owner_type = 'EXPENSE' AND d.owner_id = e.id) AS receipts FROM expenses e JOIN users u ON u.id = e.user_id"
                        + " WHERE e.day BETWEEN :from AND :to AND (:office OR e.user_id IN (:team)) ORDER BY e.day DESC, e.id DESC LIMIT 2000", p));
    }

    @PostMapping("/api/claims/leaves")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> requestLeave(@RequestBody Leave l) {
        Scope.Me me = scope.me();
        LocalDate from = Sql.need(l.fromDay(), "First day"), to = Sql.need(l.toDay(), "Last day");
        if (to.isBefore(from)) throw new IllegalArgumentException("The last day is before the first");
        if (from.isBefore(LocalDate.now().minusDays(30)) || to.isAfter(from.plusDays(180))) throw new IllegalArgumentException("Check the dates");
        sql.row("Account", "SELECT id FROM users WHERE id = :u FOR UPDATE", "u", me.id());
        if (sql.exists("SELECT id FROM leaves WHERE user_id = :u AND status IN ('SUBMITTED', 'APPROVED') AND from_day <= :to AND to_day >= :from", "u", me.id(), "from", from, "to", to)) throw new IllegalStateException("You already have leave in this period");
        sql.insert("leaves", "user_id", me.id(), "kind", Sql.oneOf(l.kind(), LEAVES, "type of leave"), "from_day", from, "to_day", to, "reason", sql.need(l.reason(), "Reason"), "status", "SUBMITTED", "created_at", LocalDateTime.now());
        notifier.tellSuperior(me.id(), me.name() + " asks for leave from " + from, "/admin/approvals");
        return Map.of("message", "Sent");
    }

    @PostMapping("/api/claims/expenses")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Long> claim(@RequestBody Expense e) {
        Scope.Me me = scope.me();
        LocalDate day = Sql.need(e.day(), "Day");
        if (day.isAfter(LocalDate.now()) || day.isBefore(LocalDate.now().minusDays(60))) throw new IllegalArgumentException("Expenses can be claimed for the last 60 days");
        Sql.oneOf(e.kind(), EXPENSES, "type of expense");
        BigDecimal amount = e.amount(), km = null;
        if (e.kind().equals("TRAVEL")) { // own vehicle: distance x the company's rate, never a typed amount
            BigDecimal rate = new BigDecimal(sql.setting("crm_km_rate", "0"));
            if (rate.signum() == 0) throw new IllegalStateException("The rate per km is not set yet. An administrator enters it in Settings.");
            km = Sql.need(e.distanceKm(), "Distance");
            if (km.signum() <= 0 || km.compareTo(BigDecimal.valueOf(1500)) > 0) throw new IllegalArgumentException("Check the distance");
            sql.need(e.fromPlace(), "From");
            sql.need(e.toPlace(), "To");
            amount = km.multiply(rate);
        }
        if (amount == null || amount.signum() <= 0 || amount.compareTo(BigDecimal.valueOf(1_000_000)) > 0) throw new IllegalArgumentException("Enter a valid amount");
        if (e.kind().equals("OTHER")) sql.need(e.note(), "Note");
        if (e.kind().equals("DAILY_ALLOWANCE")) {
            sql.row("Account", "SELECT id FROM users WHERE id = :u FOR UPDATE", "u", me.id());
            if (sql.exists("SELECT id FROM expenses WHERE user_id = :u AND day = :d AND kind = 'DAILY_ALLOWANCE' AND status <> 'REJECTED'", "u", me.id(), "d", day)) throw new IllegalStateException("The daily allowance for this day is already claimed");
        }
        long id = sql.insert("expenses", "user_id", me.id(), "day", day, "kind", e.kind(), "from_place", sql.text(e.fromPlace()), "to_place", sql.text(e.toPlace()), "distance_km", km,
                "amount", amount.setScale(2, RoundingMode.HALF_UP), "note", sql.text(e.note()), "status", "SUBMITTED", "created_at", LocalDateTime.now());
        notifier.tellSuperior(me.id(), "Expense claim of " + me.name(), "/admin/approvals");
        return Map.of("id", id);
    }

    /** Takes back an own request that nobody has decided on yet. */
    @DeleteMapping("/api/claims/{kind}/{id}")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> withdraw(@PathVariable String kind, @PathVariable long id) {
        String table = Sql.oneOf(kind, Set.of("leaves", "expenses"), "request");
        if (sql.run("DELETE FROM " + table + " WHERE id = :id AND user_id = :u AND status = 'SUBMITTED'", "id", id, "u", scope.me().id()) == 0) throw new IllegalStateException("Only your own requests without a decision can be taken back");
        if (kind.equals("expenses")) sql.run("DELETE FROM documents WHERE owner_type = 'EXPENSE' AND owner_id = :id", "id", id);
        return Map.of("message", "Deleted");
    }

    @PostMapping("/api/claims/expenses/{id}/paid")
    public Map<String, String> paid(@PathVariable long id, @RequestBody Paid p) {
        if (!scope.me().office()) throw new org.springframework.security.access.AccessDeniedException("finance only");
        if (sql.run("UPDATE expenses SET status = 'PAID', payment_reference = :r, paid_at = :now WHERE id = :id AND status = 'APPROVED'", "r", sql.need(p.reference(), "Payment reference"), "now", LocalDateTime.now(), "id", id) == 0) {
            throw new IllegalStateException("This expense is not approved, or already paid");
        }
        notifier.tell(sql.row("Expense", "SELECT user_id FROM expenses WHERE id = :id", "id", id).id("userId"), "An expense was paid to you", "/admin/claims");
        return Map.of("message", "Saved");
    }
}
