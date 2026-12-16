package com.pharmacms.backend.core;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Who is asking, and whose records they may see: a representative their own, a manager those of everyone
 * below them, administrators all. Billing sees every customer and order but no field records.
 */
@Component
public class Scope {
    /** team includes the person; -1 keeps IN (...) valid when a list is empty. all = no restriction */
    public record Me(long id, String name, String email, boolean admin, boolean manager, boolean billing, boolean rep, boolean quality,
                     List<Long> team, List<Long> units) {
        public boolean sees(Long userId) { return admin || (userId != null && team.contains(userId)); }
        /** May decide on this person's requests: never on one's own. */
        public boolean leads(Long userId) { return userId != null && userId != id && (admin || (manager && team.contains(userId))); }
        public boolean office() { return admin || billing; }
        /** Parameters for the conditions below */
        public Map<String, Object> params() { return Map.of("office", office(), "admin", admin, "team", team, "units", units); }
    }

    /** Conditions on an aliased table; pass me.params() */
    public static String partner(String alias) {
        return "(:office OR " + alias + ".assigned_rep_id IN (:team) OR " + alias + ".territory_id IN (:units))";
    }
    public static String staff(String column) { return "(:admin OR " + column + " IN (:team))"; }
    public static String orders(String alias) { return "(:office OR " + alias + ".user_id IN (:team))"; }

    private final Sql sql;

    public Scope(Sql sql) {
        this.sql = sql;
    }

    public Me me() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Set<String> roles = new HashSet<>();
        auth.getAuthorities().forEach(a -> roles.add(a.getAuthority()));
        Row user = sql.row("Account", "SELECT u.id, u.name, p.unit_id FROM users u LEFT JOIN staff_profiles p ON p.user_id = u.id WHERE u.email = :email", "email", auth.getName());
        long id = user.id("id");
        boolean manager = roles.contains("ROLE_MANAGER");
        // UNION (not UNION ALL) ends the recursion even if someone entered a circle
        List<Long> team = !manager ? List.of(id) : ids("""
                WITH RECURSIVE t AS (SELECT :id AS id UNION SELECT p.user_id FROM staff_profiles p JOIN t ON p.manager_id = t.id) SELECT id FROM t""", "id", id);
        List<Long> units = new ArrayList<>(ids("""
                WITH RECURSIVE t AS (SELECT unit_id AS id FROM staff_profiles WHERE user_id IN (:team) AND unit_id IS NOT NULL
                  UNION SELECT u.id FROM org_units u JOIN t ON u.parent_id = t.id) SELECT id FROM t""", "team", team));
        units.add(-1L);
        return new Me(id, user.str("name"), auth.getName(), roles.contains("ROLE_ADMIN"), manager, roles.contains("ROLE_BILLING"),
                roles.contains("ROLE_MR"), roles.contains("ROLE_QUALITY"), team, units);
    }

    private List<Long> ids(String query, Object... p) {
        return sql.rows(query, p).stream().map(r -> r.id("id")).toList();
    }

    /** The user whose records are requested: the person themselves unless a visible other one is named. */
    public long person(Me me, Long wanted) {
        if (wanted == null || wanted == me.id()) return me.id();
        if (!me.sees(wanted)) throw new AccessDeniedException("not in the team");
        return wanted;
    }

    public Row customer(Me me, Long id) {
        return sql.row("Customer", "SELECT c.* FROM customers c WHERE c.id = :id AND " + partner("c"), "id", id, me.params());
    }

    public Row doctor(Me me, Long id) {
        return sql.row("Doctor", "SELECT d.* FROM doctors d WHERE d.id = :id AND " + partner("d"), "id", id, me.params());
    }
}
