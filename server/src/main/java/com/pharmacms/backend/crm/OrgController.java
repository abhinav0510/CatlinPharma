package com.pharmacms.backend.crm;

import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

/** Divisions, the territory tree, who reports to whom, and targets. Changes: administrators (targets also managers). */
@RestController
@RequestMapping("/api/org")
public class OrgController {
    public record Named(Long id, String name) {}
    public record Unit(Long id, Long parentId, String level, String name) {}
    public record Profile(String employeeCode, String designation, String phone, LocalDate joinedOn, Long managerId, Long divisionId, Long unitId) {}
    public record Target(Long userId, YearMonth month, String metric, BigDecimal value) {}
    private static final Set<String> METRICS = Set.of("SALES", "DOCTOR_VISITS", "CHEMIST_VISITS", "DAILY_VISITS");

    private final Sql sql;
    private final Scope scope;

    public OrgController(Sql sql, Scope scope) {
        this.sql = sql;
        this.scope = scope;
    }

    @GetMapping
    public Map<String, Object> overview() {
        Scope.Me me = scope.me();
        return Map.of("levels", levels(), "divisions", sql.rows("SELECT * FROM divisions ORDER BY name"), "units", sql.rows("SELECT * FROM org_units ORDER BY name"),
                "staff", sql.rows("""
                        SELECT u.id, u.name, u.email, u.role, u.extra_roles, u.is_active, p.employee_code, p.designation, p.phone, p.joined_on, p.manager_id, p.division_id, p.unit_id
                        FROM users u LEFT JOIN staff_profiles p ON p.user_id = u.id
                        WHERE (:office OR u.id IN (:team)) ORDER BY u.name""", "office", me.office(), "team", me.team()));
    }

    private List<String> levels() {
        return Arrays.stream(sql.setting("crm_levels", "Zone,Region,Area,Territory").split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    @PostMapping("/divisions")
    public Map<String, String> saveDivision(@RequestBody Named d) {
        String name = sql.need(d.name(), "Name");
        if (d.id() == null) sql.insert("divisions", "name", name);
        else sql.update("divisions", d.id(), "name", name);
        return Map.of("message", "Saved");
    }

    @DeleteMapping("/divisions/{id}")
    public Map<String, String> deleteDivision(@PathVariable long id) {
        sql.run("DELETE FROM divisions WHERE id = :id", "id", id);
        return Map.of("message", "Deleted");
    }

    @PostMapping("/units")
    public Map<String, String> saveUnit(@RequestBody Unit u) {
        List<String> levels = levels();
        String name = sql.need(u.name(), "Name"), level = Sql.oneOf(u.level(), levels, "level");
        if (u.parentId() != null) {
            Row parent = sql.row("Parent", "SELECT * FROM org_units WHERE id = :id", "id", u.parentId());
            if (levels.indexOf(parent.str("level")) >= levels.indexOf(level)) throw new IllegalArgumentException("A " + level + " cannot be below a " + parent.str("level"));
        }
        if (u.id() == null) {
            sql.insert("org_units", "name", name, "level", level, "parent_id", u.parentId());
        } else {
            boolean wrongChild = sql.rows("SELECT level FROM org_units WHERE parent_id = :id", "id", u.id()).stream().anyMatch(c -> levels.indexOf(c.str("level")) <= levels.indexOf(level));
            if (wrongChild) throw new IllegalArgumentException("Units below this one would be on the wrong level");
            sql.update("org_units", u.id(), "name", name, "level", level, "parent_id", u.parentId());
        }
        return Map.of("message", "Saved");
    }

    @DeleteMapping("/units/{id}")
    public Map<String, String> deleteUnit(@PathVariable long id) {
        sql.run("DELETE FROM org_units WHERE id = :id", "id", id);
        return Map.of("message", "Deleted");
    }

    @PutMapping("/staff/{userId}")
    @Transactional
    public Map<String, String> saveProfile(@PathVariable long userId, @RequestBody Profile p) {
        sql.row("Account", "SELECT id FROM users WHERE id = :id", "id", userId);
        if (p.managerId() != null) {
            Row boss = sql.row("Manager", "SELECT role, extra_roles FROM users WHERE id = :id", "id", p.managerId());
            String roles = boss.str("role") + "," + boss.str("extraRoles");
            if (!roles.contains("ROLE_MANAGER") && !roles.contains("ADMIN")) throw new IllegalArgumentException("The manager needs the role Sales manager or Administrator");
            boolean circle = sql.rows("""
                    WITH RECURSIVE up AS (SELECT :boss AS id UNION SELECT p.manager_id FROM staff_profiles p JOIN up ON p.user_id = up.id WHERE p.manager_id IS NOT NULL)
                    SELECT id FROM up""", "boss", p.managerId()).stream().anyMatch(r -> r.id("id") == userId);
            if (circle) throw new IllegalArgumentException("This person is above the chosen manager, so they cannot report to them");
        }
        sql.run("""
                INSERT INTO staff_profiles (user_id, employee_code, designation, phone, joined_on, manager_id, division_id, unit_id) VALUES (:u, :c, :d, :p, :j, :m, :v, :t)
                ON CONFLICT (user_id) DO UPDATE SET employee_code = EXCLUDED.employee_code, designation = EXCLUDED.designation, phone = EXCLUDED.phone,
                  joined_on = EXCLUDED.joined_on, manager_id = EXCLUDED.manager_id, division_id = EXCLUDED.division_id, unit_id = EXCLUDED.unit_id""",
                "u", userId, "c", sql.text(p.employeeCode()), "d", sql.text(p.designation()), "p", sql.text(p.phone()), "j", p.joinedOn(), "m", p.managerId(), "v", p.divisionId(), "t", p.unitId());
        return Map.of("message", "Saved");
    }

    @GetMapping("/targets")
    public List<Row> targets(@RequestParam YearMonth month) {
        return sql.rows("SELECT t.*, u.name FROM targets t JOIN users u ON u.id = t.user_id WHERE month = :m AND " + Scope.staff("t.user_id") + " ORDER BY u.name, metric", "m", month.atDay(1), scope.me().params());
    }

    /** value 0 removes the target */
    @PostMapping("/targets")
    public Map<String, String> saveTarget(@RequestBody Target t) {
        if (!scope.me().leads(Sql.need(t.userId(), "Person"))) throw new IllegalArgumentException("Targets are set by the manager or an administrator");
        Sql.oneOf(t.metric(), METRICS, "target");
        BigDecimal value = Sql.need(t.value(), "Value");
        if (value.signum() < 0) throw new IllegalArgumentException("The target cannot be negative");
        LocalDate month = Sql.need(t.month(), "Month").atDay(1);
        if (value.signum() == 0) sql.run("DELETE FROM targets WHERE user_id = :u AND month = :m AND metric = :k", "u", t.userId(), "m", month, "k", t.metric());
        else sql.run("INSERT INTO targets (user_id, month, metric, value) VALUES (:u, :m, :k, :v) ON CONFLICT (user_id, month, metric) DO UPDATE SET value = EXCLUDED.value", "u", t.userId(), "m", month, "k", t.metric(), "v", value);
        return Map.of("message", "Saved");
    }
}
