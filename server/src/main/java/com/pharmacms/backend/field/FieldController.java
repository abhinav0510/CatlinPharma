package com.pharmacms.backend.field;

import com.pharmacms.backend.core.Notifier;
import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import com.pharmacms.backend.field.VisitChecks.Point;
import com.pharmacms.backend.promo.SampleRules;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.*;
import java.util.*;

/**
 * The working day of a representative: attendance, visits and the daily call report. The phone sends its own
 * times (in milliseconds) because it may have been offline; the server notes when it heard of them.
 */
@RestController
@RequestMapping("/api/field")
public class FieldController {
    public record Moment(Long at, Double lat, Double lng, Integer accuracy) {}
    public record Detail(Long productId, Long materialId, String response) {}
    public record Sample(Long requestId, Integer quantity) {}
    public record Visit(String clientId, Long doctorId, Long customerId, Moment checkIn, Moment checkOut, String outcome, String notes, Long jointWithId,
                        List<Detail> products, List<Sample> samples, LocalDate followUpOn, String followUpNote) {}
    public record Report(LocalDate day, String summary) {}
    /** Older work cannot be entered any more, so a month cannot be filled in at its end. */
    private static final int MAX_DAYS_LATE = 3;
    private static final Set<String> OUTCOMES = Set.of("MET", "NOT_AVAILABLE", "ORDER_TAKEN", "CLOSED");
    private static final Set<String> RESPONSES = Set.of("POSITIVE", "NEUTRAL", "NEGATIVE");

    private final Sql sql;
    private final Scope scope;
    private final Notifier notifier;
    private final SampleRules samples;

    public FieldController(Sql sql, Scope scope, Notifier notifier, SampleRules samples) {
        this.sql = sql;
        this.scope = scope;
        this.notifier = notifier;
        this.samples = samples;
    }

    /** Everything the phone needs for the day, also without a connection. */
    @GetMapping("/today")
    public Map<String, Object> today() {
        Scope.Me me = scope.me();
        LocalDate today = LocalDate.now();
        Map<String, Object> all = new LinkedHashMap<>();
        all.put("me", me.id());
        all.put("day", today);
        all.put("attendance", sql.find("SELECT start_at, end_at FROM attendance WHERE user_id = :u AND day = :d", "u", me.id(), "d", today).orElse(null));
        all.put("report", sql.find("SELECT status, summary, decision_note FROM day_reports WHERE user_id = :u AND day = :d", "u", me.id(), "d", today).orElse(null));
        all.put("openDays", sql.rows("""
                SELECT a.day AS id, a.day, (SELECT COUNT(*) FROM visits v WHERE v.user_id = a.user_id AND v.day = a.day) AS visits, r.status, r.decision_note FROM attendance a
                LEFT JOIN day_reports r ON r.user_id = a.user_id AND r.day = a.day WHERE a.user_id = :u AND a.day >= :from AND (r.id IS NULL OR r.status = 'REJECTED') ORDER BY a.day""",
                "u", me.id(), "from", today.minusDays(31)));
        all.put("plan", sql.rows("SELECT e.id, e.activity, e.doctor_id, e.customer_id, e.note, p.status FROM tour_plan_entries e JOIN tour_plans p ON p.id = e.plan_id WHERE p.user_id = :u AND e.day = :d ORDER BY e.id", "u", me.id(), "d", today));
        all.put("visits", visits("v.user_id = :u AND v.day = :d", "u", me.id(), "d", today));
        all.put("doctors", sql.rows("SELECT d.id, d.name, d.speciality, d.grade, d.city, d.phone, d.address, d.registration_number IS NOT NULL AND d.address IS NOT NULL AS samples_ok FROM doctors d WHERE d.is_active AND " + Scope.partner("d") + " ORDER BY d.name LIMIT 3000", me.params()));
        all.put("customers", sql.rows("SELECT c.id, c.name, c.type, c.city, c.phone FROM customers c WHERE c.is_active AND c.type <> 'PATIENT' AND c.status <> 'REJECTED' AND " + Scope.partner("c") + " ORDER BY c.name LIMIT 3000", me.params()));
        all.put("products", sql.rows("SELECT id, name, strength FROM products WHERE is_active ORDER BY name"));
        all.put("materials", sql.rows("SELECT id, title, version, product_id FROM promo_materials WHERE status = 'APPROVED' AND valid_until >= :d ORDER BY title", "d", today));
        all.put("samples", samples.balances(me.id()));
        all.put("colleagues", sql.rows("SELECT u.id, u.name FROM users u JOIN staff_profiles p ON p.manager_id = u.id WHERE p.user_id = :u", "u", me.id()));
        all.put("followUps", sql.rows("""
                SELECT i.id, i.note, i.follow_up_on, i.doctor_id, i.customer_id, COALESCE(d.name, c.name, l.company) AS name, COALESCE(d.phone, c.phone, l.phone) AS phone FROM interactions i
                LEFT JOIN doctors d ON d.id = i.doctor_id LEFT JOIN customers c ON c.id = i.customer_id LEFT JOIN leads l ON l.id = i.lead_id
                WHERE i.user_id = :u AND i.done_at IS NULL AND i.follow_up_on <= :d ORDER BY i.follow_up_on LIMIT 50""", "u", me.id(), "d", today));
        all.put("targets", sql.rows("SELECT metric AS id, metric, value FROM targets WHERE user_id = :u AND month = :m", "u", me.id(), "m", today.withDayOfMonth(1)));
        return all;
    }

    // ---- attendance ----

    /** Sending it again changes nothing, so the phone may repeat it. */
    @PostMapping("/day/start")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> start(@RequestBody Moment m) {
        Scope.Me me = scope.me();
        LocalDateTime at = time(m);
        if (sql.exists("SELECT id FROM leaves WHERE user_id = :u AND status = 'APPROVED' AND :d BETWEEN from_day AND to_day", "u", me.id(), "d", at.toLocalDate())) {
            throw new IllegalStateException("You have approved leave on this day");
        }
        Point p = point(m);
        sql.run("INSERT INTO attendance (user_id, day, start_at, start_lat, start_lng, received_at) VALUES (:u, :d, :at, :lat, :lng, :now) ON CONFLICT (user_id, day) DO NOTHING",
                "u", me.id(), "d", at.toLocalDate(), "at", at, "lat", p == null ? null : p.lat(), "lng", p == null ? null : p.lng(), "now", LocalDateTime.now());
        return Map.of("message", "Saved");
    }

    @PostMapping("/day/end")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> end(@RequestBody Moment m) {
        Scope.Me me = scope.me();
        LocalDateTime at = time(m);
        Row a = attendance(me.id(), at.toLocalDate());
        if (a.get("endAt") != null) return Map.of("message", "Saved");
        if (at.isBefore(a.time("startAt"))) throw new IllegalArgumentException("The day cannot end before it started");
        Point p = point(m);
        sql.update("attendance", a.id("id"), "end_at", at, "end_lat", p == null ? null : p.lat(), "end_lng", p == null ? null : p.lng());
        return Map.of("message", "Saved");
    }

    private Row attendance(long userId, LocalDate day) {
        return sql.find("SELECT * FROM attendance WHERE user_id = :u AND day = :d FOR UPDATE", "u", userId, "d", day)
                .orElseThrow(() -> new IllegalStateException("Start the day first (" + day + ")"));
    }

    private static LocalDateTime time(Moment m) {
        if (m == null || m.at() == null) throw new IllegalArgumentException("The time is missing");
        LocalDateTime at = LocalDateTime.ofInstant(Instant.ofEpochMilli(m.at()), ZoneId.systemDefault());
        if (at.isAfter(LocalDateTime.now().plusMinutes(5))) throw new IllegalArgumentException("The clock of your phone is ahead. Correct it first.");
        if (at.toLocalDate().isBefore(LocalDate.now().minusDays(MAX_DAYS_LATE))) throw new IllegalArgumentException("Work can be sent for " + MAX_DAYS_LATE + " days at most. Ask your manager.");
        return at;
    }

    private static Point point(Moment m) {
        if (m.lat() == null || m.lng() == null) return null;
        if (Math.abs(m.lat()) > 90 || Math.abs(m.lng()) > 180) throw new IllegalArgumentException("The location is not valid");
        return Point.of(m.lat(), m.lng());
    }

    // ---- visits ----

    /**
     * The first call checks in, the next one with the same clientId checks out; offline work arrives as one call with both.
     * A finished visit that arrives again is answered with the stored one.
     */
    @PostMapping("/visits")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, Object> visit(@RequestBody Visit v) {
        Scope.Me me = scope.me();
        if (v.clientId() == null || !v.clientId().matches("[A-Za-z0-9-]{10,64}")) throw new IllegalArgumentException("The visit has no valid id");
        LocalDateTime in = time(v.checkIn());
        LocalDate day = in.toLocalDate();
        attendance(me.id(), day); // also makes simultaneous calls of one person wait for each other
        Row old = sql.find("SELECT * FROM visits WHERE user_id = :u AND client_id = :c", "u", me.id(), "c", v.clientId()).orElse(null);
        if (old != null && old.get("checkOutAt") != null) return Map.of("id", old.id("id"), "repeated", true);
        if (sql.exists("SELECT id FROM day_reports WHERE user_id = :u AND day = :d AND status <> 'REJECTED'", "u", me.id(), "d", day)) throw new IllegalStateException("The report for this day was already sent");

        long id = old != null ? old.id("id") : checkIn(me, v, in, day);
        if (v.checkOut() != null) checkOut(me, id, v);
        return Map.of("id", id, "repeated", false);
    }

    private long checkIn(Scope.Me me, Visit v, LocalDateTime in, LocalDate day) {
        if ((v.doctorId() == null) == (v.customerId() == null)) throw new IllegalArgumentException("Choose a doctor or a customer");
        Row target = v.doctorId() != null ? scope.doctor(me, v.doctorId()) : scope.customer(me, v.customerId());
        if (!target.yes("isActive")) throw new IllegalStateException(target.str("name") + " is inactive");
        boolean planned = sql.exists("SELECT e.id FROM tour_plan_entries e JOIN tour_plans p ON p.id = e.plan_id WHERE p.user_id = :u AND p.status = 'APPROVED' AND e.day = :d AND (e.doctor_id = :doc OR e.customer_id = :cust)",
                "u", me.id(), "d", day, "doc", v.doctorId(), "cust", v.customerId());
        Point here = point(v.checkIn()), known = Point.of(target.dec("latitude"), target.dec("longitude"));
        try {
            return sql.insert("visits", "user_id", me.id(), "client_id", v.clientId(), "day", day, "doctor_id", v.doctorId(), "customer_id", v.customerId(), "planned", planned, "check_in_at", in,
                    "in_lat", here == null ? null : here.lat(), "in_lng", here == null ? null : here.lng(), "in_accuracy", v.checkIn().accuracy(),
                    "distance_m", here == null || known == null ? null : VisitChecks.metres(here, known), "received_at", LocalDateTime.now());
        } catch (DuplicateKeyException e) {
            throw new IllegalStateException("You already have a visit to " + target.str("name") + " on this day");
        }
    }

    private void checkOut(Scope.Me me, long id, Visit v) {
        Row visit = sql.row("Visit", "SELECT * FROM visits WHERE id = :id", "id", id);
        LocalDateTime in = visit.time("checkInAt"), out = time(v.checkOut());
        if (out.isBefore(in)) throw new IllegalArgumentException("The visit cannot end before it started");
        if (!out.toLocalDate().equals(in.toLocalDate())) throw new IllegalArgumentException("A visit must end on the day it started");
        Row before = sql.find("SELECT in_lat, in_lng, out_lat, out_lng, check_out_at FROM visits WHERE user_id = :u AND day = :d AND id <> :id AND check_in_at <= :in AND check_out_at IS NOT NULL ORDER BY check_in_at DESC LIMIT 1",
                "u", me.id(), "d", visit.day("day"), "id", id, "in", in).orElse(null);
        boolean overlaps = sql.exists("SELECT id FROM visits WHERE user_id = :u AND day = :d AND id <> :id AND check_in_at < :out AND check_out_at > :in", "u", me.id(), "d", visit.day("day"), "id", id, "in", in, "out", out);
        Point last = before == null ? null : before.get("outLat") != null ? Point.of(before.dec("outLat"), before.dec("outLng")) : Point.of(before.dec("inLat"), before.dec("inLng"));
        Integer accuracy = visit.get("inAccuracy") == null ? null : visit.num("inAccuracy"), distance = visit.get("distanceM") == null ? null : visit.num("distanceM");
        List<String> flags = VisitChecks.flags(Point.of(visit.dec("inLat"), visit.dec("inLng")), accuracy, distance, Integer.parseInt(sql.setting("crm_visit_radius", "500")),
                in, out, visit.time("receivedAt"), last, before == null ? null : before.time("checkOutAt"), overlaps);
        Point p = point(v.checkOut());
        if (v.jointWithId() != null && sql.rows("SELECT manager_id FROM staff_profiles WHERE user_id = :u AND manager_id = :m", "u", me.id(), "m", v.jointWithId()).isEmpty()) throw new IllegalArgumentException("A joint visit is one with your manager");
        sql.update("visits", id, "check_out_at", out, "out_lat", p == null ? null : p.lat(), "out_lng", p == null ? null : p.lng(), "flags", String.join(",", flags),
                "outcome", Sql.oneOf(v.outcome(), OUTCOMES, "result"), "notes", sql.text(v.notes()), "joint_with_id", v.jointWithId());

        for (Detail d : Objects.requireNonNullElse(v.products(), List.<Detail>of())) {
            if (d.materialId() != null && !sql.exists("SELECT id FROM promo_materials WHERE id = :m AND product_id = :p AND status = 'APPROVED' AND valid_until >= :day", "m", d.materialId(), "p", d.productId(), "day", visit.day("day"))) {
                throw new IllegalStateException("This material is not approved for the product");
            }
            sql.insert("visit_products", "visit_id", id, "product_id", Sql.need(d.productId(), "Product"), "material_id", d.materialId(), "response", d.response() == null ? null : Sql.oneOf(d.response(), RESPONSES, "response"));
        }
        for (Sample s : Objects.requireNonNullElse(v.samples(), List.<Sample>of())) samples.give(me.id(), id, visit.id("doctorId"), visit.day("day"), s.requestId(), s.quantity());
        if (v.followUpOn() != null) {
            String note = sql.text(v.followUpNote());
            sql.insert("interactions", "user_id", me.id(), "doctor_id", visit.id("doctorId"), "customer_id", visit.id("customerId"), "kind", "NOTE", "note", note == null ? "Follow-up of the visit" : note, "follow_up_on", v.followUpOn(), "created_at", LocalDateTime.now());
        }
    }

    private List<Row> visits(String where, Object... p) {
        return sql.rows("""
                SELECT v.*, u.name AS who, COALESCE(d.name, c.name) AS name, CASE WHEN v.doctor_id IS NULL THEN c.type ELSE 'DOCTOR' END AS type, CAST(FLOOR(EXTRACT(EPOCH FROM v.check_out_at - v.check_in_at) / 60) AS integer) AS minutes, j.name AS joint_with,
                  (SELECT string_agg(CAST(p.name AS text), ', ' ORDER BY p.name) FROM visit_products vp JOIN products p ON p.id = vp.product_id WHERE vp.visit_id = v.id) AS products,
                  (SELECT SUM(s.quantity) FROM sample_distributions s WHERE s.visit_id = v.id) AS samples
                FROM visits v JOIN users u ON u.id = v.user_id LEFT JOIN doctors d ON d.id = v.doctor_id LEFT JOIN customers c ON c.id = v.customer_id LEFT JOIN users j ON j.id = v.joint_with_id
                WHERE\s""" + where + " ORDER BY v.check_in_at DESC LIMIT 1000", p);
    }

    @GetMapping("/visits")
    public List<Row> list(@RequestParam LocalDate from, @RequestParam LocalDate to, @RequestParam(required = false) Long userId) {
        Scope.Me me = scope.me();
        return visits("v.day BETWEEN :from AND :to AND (CAST(:user AS bigint) IS NULL OR v.user_id = :user) AND " + Scope.staff("v.user_id"), "from", from, "to", to, "user", userId, me.params());
    }

    /** The manager's view of one day: who works, where they were last, how far they are with the plan. */
    @GetMapping("/team")
    public List<Row> team(@RequestParam LocalDate day) {
        return sql.rows("""
                SELECT u.id, u.name, t.name AS territory, a.start_at, a.end_at, r.status AS report,
                  (SELECT COUNT(*) FROM tour_plan_entries e JOIN tour_plans p ON p.id = e.plan_id WHERE p.user_id = u.id AND p.status = 'APPROVED' AND e.day = :day AND e.activity = 'VISIT') AS planned,
                  (SELECT COUNT(*) FROM visits v WHERE v.user_id = u.id AND v.day = :day) AS visits,
                  (SELECT COUNT(*) FROM visits v WHERE v.user_id = u.id AND v.day = :day AND v.flags <> '') AS warnings,
                  (SELECT MAX(v.check_in_at) FROM visits v WHERE v.user_id = u.id AND v.day = :day) AS last_visit,
                  (SELECT l.kind FROM leaves l WHERE l.user_id = u.id AND l.status = 'APPROVED' AND :day BETWEEN l.from_day AND l.to_day LIMIT 1) AS on_leave
                FROM users u LEFT JOIN staff_profiles s ON s.user_id = u.id LEFT JOIN org_units t ON t.id = s.unit_id LEFT JOIN attendance a ON a.user_id = u.id AND a.day = :day
                LEFT JOIN day_reports r ON r.user_id = u.id AND r.day = :day
                WHERE u.is_active AND (u.role IN ('ROLE_MR', 'ROLE_MANAGER') OR 'ROLE_MR' = ANY(string_to_array(u.extra_roles, ','))) AND\s""" + Scope.staff("u.id") + " ORDER BY u.name", "day", day, scope.me().params());
    }

    /** Attendance of a month, one row per person and day */
    @GetMapping("/attendance")
    public List<Row> attendance(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return sql.rows("SELECT a.id, u.name, a.day, a.start_at, a.end_at, CAST(FLOOR(EXTRACT(EPOCH FROM a.end_at - a.start_at) / 60) AS integer) AS minutes, a.start_lat, a.start_lng FROM attendance a JOIN users u ON u.id = a.user_id WHERE a.day BETWEEN :from AND :to AND "
                + Scope.staff("a.user_id") + " ORDER BY a.day DESC, u.name LIMIT 5000", "from", from, "to", to, scope.me().params());
    }

    // ---- daily call report ----

    @PostMapping("/report")
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Map<String, String> report(@RequestBody Report r) {
        Scope.Me me = scope.me();
        LocalDate day = Sql.need(r.day(), "Day");
        attendance(me.id(), day);
        if (sql.exists("SELECT id FROM visits WHERE user_id = :u AND day = :d AND check_out_at IS NULL", "u", me.id(), "d", day)) throw new IllegalStateException("A visit of this day is still open. Finish it first.");
        Row old = sql.find("SELECT id, status FROM day_reports WHERE user_id = :u AND day = :d FOR UPDATE", "u", me.id(), "d", day).orElse(null);
        if (old != null && !"REJECTED".equals(old.str("status"))) throw new IllegalStateException("The report for this day was already sent");
        if (old == null) sql.insert("day_reports", "user_id", me.id(), "day", day, "summary", sql.text(r.summary()), "status", "SUBMITTED", "submitted_at", LocalDateTime.now());
        else sql.update("day_reports", old.id("id"), "summary", sql.text(r.summary()), "status", "SUBMITTED", "submitted_at", LocalDateTime.now());
        notifier.tellSuperior(me.id(), "Day report of " + me.name() + " for " + day, "/admin/approvals");
        return Map.of("message", "Saved");
    }
}
