package com.pharmacms.backend.crm;

import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Healthcare professionals. They are never customers: no prices, credit, schemes or invoices. */
@RestController
@RequestMapping("/api/doctors")
public class DoctorController {
    public record Doctor(String name, String speciality, String qualification, String registrationNumber, String council, String grade, String phone, String email,
                         String address, String city, Long territoryId, Long assignedRepId, Boolean isActive) {}
    public record Link(Long customerId, String relation) {}

    private final Sql sql;
    private final Scope scope;

    public DoctorController(Sql sql, Scope scope) {
        this.sql = sql;
        this.scope = scope;
    }

    /** 50 per page */
    @GetMapping
    public Map<String, Object> list(@RequestParam(defaultValue = "") String q, @RequestParam(required = false) Long territoryId,
                                    @RequestParam(defaultValue = "") String grade, @RequestParam(defaultValue = "0") int page) {
        Scope.Me me = scope.me();
        String where = " FROM doctors d LEFT JOIN org_units t ON t.id = d.territory_id LEFT JOIN users r ON r.id = d.assigned_rep_id WHERE " + Scope.partner("d")
                + " AND (d.name LIKE :q OR d.city LIKE :q OR d.speciality LIKE :q OR d.phone LIKE :q) AND (:unit IS NULL OR d.territory_id = :unit) AND (:grade = '' OR d.grade = :grade)";
        Object[] p = {"q", like(q), "unit", territoryId, "grade", grade, me.params()};
        return Map.of("total", sql.value(Long.class, "SELECT COUNT(*)" + where, p),
                "rows", sql.rows("SELECT d.*, t.name AS territory, r.name AS rep, (SELECT MAX(day) FROM visits v WHERE v.doctor_id = d.id) AS last_visit" + where
                        + " ORDER BY d.name, d.id LIMIT 50 OFFSET " + Math.max(0, page) * 50L, p));
    }

    private static String like(String q) {
        return "%" + q.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    @PostMapping
    @Transactional
    public Map<String, Long> create(@RequestBody Doctor d) {
        Scope.Me me = scope.me();
        long id = sql.insert("doctors", "name", sql.need(d.name(), "Name"), "created_at", LocalDateTime.now());
        save(me, id, d, true);
        return Map.of("id", id);
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String, Long> update(@PathVariable long id, @RequestBody Doctor d) {
        Scope.Me me = scope.me();
        scope.doctor(me, id);
        save(me, id, d, false);
        return Map.of("id", id);
    }

    private void save(Scope.Me me, long id, Doctor d, boolean isNew) {
        if (sql.text(d.grade()) != null) Sql.oneOf(d.grade(), Set.of("A", "B", "C"), "class");
        sql.update("doctors", id, "name", sql.need(d.name(), "Name"), "speciality", sql.text(d.speciality()), "qualification", sql.text(d.qualification()),
                "registration_number", sql.text(d.registrationNumber()), "council", sql.text(d.council()), "grade", sql.text(d.grade()), "phone", sql.text(d.phone()), "email", sql.text(d.email()),
                "address", sql.text(d.address()), "city", sql.text(d.city()), "is_active", !Boolean.FALSE.equals(d.isActive()));
        // A representative adds doctors to their own list; moving them to someone else is for those above
        if (me.admin() || me.manager()) {
            if (d.assignedRepId() != null && !me.sees(d.assignedRepId())) throw new IllegalArgumentException("This person is not in your team");
            sql.update("doctors", id, "territory_id", d.territoryId(), "assigned_rep_id", d.assignedRepId() == null && !me.admin() ? Long.valueOf(me.id()) : d.assignedRepId());
        } else if (isNew) {
            Long unit = sql.find("SELECT unit_id FROM staff_profiles WHERE user_id = :id", "id", me.id()).map(r -> r.id("unitId")).orElse(null);
            sql.update("doctors", id, "assigned_rep_id", me.id(), "territory_id", unit);
        }
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> delete(@PathVariable long id) {
        Scope.Me me = scope.me();
        scope.doctor(me, id);
        if (!me.admin()) throw new IllegalStateException("Only an administrator can delete a doctor. Switch the doctor to inactive instead.");
        if (sql.exists("SELECT id FROM visits WHERE doctor_id = :id UNION ALL SELECT id FROM rcpa WHERE doctor_id = :id", "id", id)) {
            throw new IllegalStateException("This doctor has visits, which must be kept. Switch the doctor to inactive instead.");
        }
        sql.run("DELETE FROM documents WHERE owner_type = 'DOCTOR' AND owner_id = :id", "id", id);
        sql.run("DELETE FROM doctors WHERE id = :id", "id", id);
        return Map.of("message", "Deleted");
    }

    /** Replaces the places this doctor is connected with. */
    @PutMapping("/{id}/links")
    @Transactional
    public Map<String, String> link(@PathVariable long id, @RequestBody List<Link> links) {
        Scope.Me me = scope.me();
        scope.doctor(me, id);
        sql.run("DELETE FROM doctor_links WHERE doctor_id = :id", "id", id);
        for (Link l : links) {
            Row c = scope.customer(me, Sql.need(l.customerId(), "Customer"));
            sql.insert("doctor_links", "doctor_id", id, "customer_id", c.id("id"), "relation", Sql.oneOf(l.relation(), Set.of("PRACTISES_AT", "NEARBY_PHARMACY"), "connection"));
        }
        return Map.of("message", "Saved");
    }
}
