package com.pharmacms.backend.analytics;

import com.pharmacms.backend.core.Modules;
import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.core.Sql;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.*;

/**
 * Figures for a period, for the whole company or the person's team. Sales are always before tax and after returns.
 * Primary = our invoices. Secondary = what stockists report; the two are never added together.
 */
@RestController
public class AnalyticsController {
    /** One row per invoice and per credit note. Every figure that does not need products uses this, it is several times faster than the lines. */
    private static final String SALES = """
            (SELECT i.created_at AS at, i.customer_id, i.rep_id, i.territory_id, i.taxable FROM invoices i
              WHERE i.status = 'ISSUED' AND i.created_at >= :start AND i.created_at < :end
             UNION ALL
             SELECT n.created_at, i.customer_id, i.rep_id, i.territory_id, -n.taxable FROM credit_notes n JOIN invoices i ON i.id = n.invoice_id
              WHERE n.created_at >= :start AND n.created_at < :end) s""";
    /** One row per sold or returned line */
    private static final String LINES = """
            (SELECT i.created_at AS at, i.customer_id, i.rep_id, i.territory_id, b.product_id, l.quantity, l.taxable FROM invoice_items l JOIN invoices i ON i.id = l.invoice_id JOIN stock_batches b ON b.id = l.batch_id
              WHERE i.status = 'ISSUED' AND i.created_at >= :start AND i.created_at < :end
             UNION ALL
             SELECT n.created_at, i.customer_id, i.rep_id, i.territory_id, b.product_id, -c.quantity, -c.taxable FROM credit_note_items c JOIN credit_notes n ON n.id = c.credit_note_id JOIN invoice_items l ON l.id = c.invoice_item_id
              JOIN invoices i ON i.id = l.invoice_id JOIN stock_batches b ON b.id = l.batch_id WHERE n.created_at >= :start AND n.created_at < :end) s""";

    private final Sql sql;
    private final Scope scope;
    private final Modules modules;

    public AnalyticsController(Sql sql, Scope scope, Modules modules) {
        this.sql = sql;
        this.scope = scope;
        this.modules = modules;
    }

    @GetMapping("/api/analytics")
    public Map<String, Object> report(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        if (to.isBefore(from) || from.plusYears(2).isBefore(to)) throw new IllegalArgumentException("Choose a period of up to two years");
        Scope.Me me = scope.me();
        Map<String, Object> p = new HashMap<>(me.params());
        p.put("office", me.admin());
        p.put("from", from);
        p.put("to", to);
        p.put("start", from.atStartOfDay());
        p.put("end", to.plusDays(1).atStartOfDay());
        p.put("first", from.withDayOfMonth(1));
        Map<String, Object> r = new LinkedHashMap<>();
        String mine = " WHERE " + Scope.staff("s.rep_id");

        r.put("totals", sql.row("Totals", "SELECT (SELECT COALESCE(SUM(s.taxable), 0) FROM " + SALES + mine + ") AS primary_sales,"
                + " (SELECT COALESCE(SUM(s.sold * s.rate), 0) FROM stockist_statements s" + mine + " AND s.month BETWEEN :first AND :to) AS secondary_sales,"
                + " (SELECT COALESCE(SUM(i.total - i.returned - i.paid), 0) FROM invoices i WHERE i.status = 'ISSUED' AND i.customer_id IS NOT NULL AND " + Scope.staff("i.rep_id") + ") AS due,"
                + " (SELECT COUNT(*) FROM customers c WHERE c.status = 'APPROVED' AND c.created_at >= :start AND c.created_at < :end AND " + Scope.partner("c") + ") AS new_customers,"
                + " (SELECT COALESCE(SUM(e.amount), 0) FROM expenses e WHERE e.status IN ('APPROVED', 'PAID') AND e.day BETWEEN :from AND :to AND " + Scope.staff("e.user_id") + ") AS expenses", p));
        r.put("trend", sql.rows("SELECT month AS id, month, SUM(primary_sales) AS primary_sales, SUM(secondary_sales) AS secondary_sales FROM (SELECT to_char(s.at, 'YYYY-MM') AS month, s.taxable AS primary_sales, 0 AS secondary_sales FROM " + SALES + mine
                + " UNION ALL SELECT to_char(s.month, 'YYYY-MM'), 0, s.sold * s.rate FROM stockist_statements s" + mine + " AND s.month BETWEEN :first AND :to) x GROUP BY month ORDER BY month", p));
        r.put("products", sql.rows("SELECT pr.id, pr.name, SUM(x.q1) AS primary_units, SUM(x.v1) AS primary_sales, SUM(x.q2) AS secondary_units, SUM(x.v2) AS secondary_sales FROM (SELECT s.product_id, s.quantity AS q1, s.taxable AS v1, 0 AS q2, 0 AS v2 FROM " + LINES + mine
                + " UNION ALL SELECT s.product_id, 0, 0, s.sold, s.sold * s.rate FROM stockist_statements s" + mine + " AND s.month BETWEEN :first AND :to) x JOIN products pr ON pr.id = x.product_id GROUP BY pr.id, pr.name ORDER BY primary_sales DESC, pr.name LIMIT 200", p));
        r.put("customers", sql.rows("SELECT c.id, c.name, c.type, SUM(s.taxable) AS primary_sales FROM " + SALES + " JOIN customers c ON c.id = s.customer_id" + mine + " GROUP BY c.id, c.name, c.type ORDER BY primary_sales DESC LIMIT 50", p));
        r.put("territories", territories(p, mine));
        r.put("orders", sql.rows("SELECT CASE WHEN o.kind = 'QUOTE' THEN 'QUOTE' WHEN o.supplier_id IS NULL THEN 'PRIMARY' ELSE 'SECONDARY' END AS id, COUNT(*) AS total, SUM(o.taxable) AS value, COUNT(*) FILTER (WHERE o.status IN ('CONVERTED', 'APPROVED', 'CLOSED', 'SUPPLIED')) AS won,"
                + " COUNT(*) FILTER (WHERE o.status IN ('REJECTED', 'CANCELLED')) AS lost FROM sales_orders o WHERE o.created_at >= :start AND o.created_at < :end AND " + Scope.staff("o.user_id") + " GROUP BY 1", p));
        r.put("leads", sql.rows("SELECT l.stage AS id, COUNT(*) AS total, COALESCE(SUM(l.expected_value), 0) AS value FROM leads l WHERE l.created_at >= :start AND l.created_at < :end AND " + Scope.staff("l.user_id") + " GROUP BY l.stage", p));
        if (modules.on("module_field")) {
            r.put("coverage", coverage(p));
            r.put("reps", reps(p));
            r.put("expenses", sql.rows("SELECT e.kind AS id, COUNT(*) AS claims, SUM(e.amount) AS amount FROM expenses e WHERE e.status <> 'REJECTED' AND e.day BETWEEN :from AND :to AND " + Scope.staff("e.user_id") + " GROUP BY e.kind ORDER BY amount DESC", p));
            r.put("dcr", sql.row("Reports", "SELECT COUNT(*) AS days, COUNT(*) FILTER (WHERE d.status = 'APPROVED') AS approved, COUNT(*) FILTER (WHERE d.status = 'SUBMITTED') AS waiting, COUNT(*) FILTER (WHERE d.status = 'REJECTED') AS rejected, COUNT(*) FILTER (WHERE d.id IS NULL) AS missing FROM attendance a"
                    + " LEFT JOIN day_reports d ON d.user_id = a.user_id AND d.day = a.day WHERE a.day BETWEEN :from AND :to AND " + Scope.staff("a.user_id"), p));
        }
        return r;
    }

    private List<Row> territories(Map<String, Object> p, String mine) {
        // Sales are booked on the territory; a region or zone is the sum of everything below it
        return sql.rows("WITH RECURSIVE tree AS (SELECT id AS top, id FROM org_units UNION SELECT t.top, u.id FROM org_units u JOIN tree t ON u.parent_id = t.id)"
                + " SELECT o.id, o.name, o.level, SUM(x.v1) AS primary_sales, SUM(x.v2) AS secondary_sales FROM (SELECT s.territory_id, SUM(s.taxable) AS v1, 0 AS v2 FROM " + SALES + mine
                + " GROUP BY s.territory_id UNION ALL SELECT s.territory_id, 0, SUM(s.sold * s.rate) FROM stockist_statements s" + mine + " AND s.month BETWEEN :first AND :to GROUP BY s.territory_id) x JOIN tree t ON t.id = x.territory_id JOIN org_units o ON o.id = t.top GROUP BY o.id, o.name, o.level ORDER BY o.level, primary_sales DESC", p);
    }

    /** Of the active records of each kind: how many were visited in the period */
    private List<Row> coverage(Map<String, Object> p) {
        // The visited records are collected once; asking per record read the whole visits table again and again
        String visited = " FROM visits v WHERE v.day BETWEEN :from AND :to AND " + Scope.staff("v.user_id") + ") s ON s.id = ";
        return sql.rows("SELECT 'DOCTOR' AS id, COUNT(*) AS total, COUNT(s.id) AS visited FROM doctors d LEFT JOIN (SELECT DISTINCT v.doctor_id AS id" + visited + "d.id WHERE d.is_active AND " + Scope.partner("d")
                + " UNION ALL SELECT x.kind, COUNT(*), COUNT(x.seen) FROM (SELECT CASE WHEN c.type = 'PHARMACY' THEN 'CHEMIST' WHEN c.type IN ('DISTRIBUTOR', 'STOCKIST', 'WHOLESALER', 'CNF') THEN 'STOCKIST' ELSE 'INSTITUTION' END AS kind,"
                + " s.id AS seen FROM customers c LEFT JOIN (SELECT DISTINCT v.customer_id AS id" + visited + "c.id WHERE c.is_active AND c.status = 'APPROVED' AND c.type <> 'PATIENT' AND " + Scope.partner("c") + ") x GROUP BY x.kind", p);
    }

    private List<Row> reps(Map<String, Object> p) {
        return sql.rows("SELECT u.id, u.name, t.name AS territory, (SELECT COUNT(*) FROM attendance a WHERE a.user_id = u.id AND a.day BETWEEN :from AND :to) AS days, COALESCE(done.visits, 0) AS visits, COALESCE(done.doctor_visits, 0) AS doctor_visits,"
                + " COALESCE(done.warnings, 0) AS warnings, COALESCE(done.planned_done, 0) AS planned_done,"
                + " (SELECT COUNT(*) FROM tour_plan_entries e JOIN tour_plans tp ON tp.id = e.plan_id WHERE tp.user_id = u.id AND tp.status = 'APPROVED' AND e.activity = 'VISIT' AND e.day BETWEEN :from AND :to) AS planned,"
                + " COALESCE(sold.sales, 0) AS sales,"
                + " (SELECT SUM(value) FROM targets g WHERE g.user_id = u.id AND g.metric = 'SALES' AND g.month BETWEEN :first AND :to) AS sales_target,"
                + " (SELECT SUM(value) FROM targets g WHERE g.user_id = u.id AND g.metric = 'DOCTOR_VISITS' AND g.month BETWEEN :first AND :to) AS doctor_target,"
                + " (SELECT COALESCE(SUM(e.amount), 0) FROM expenses e WHERE e.user_id = u.id AND e.status IN ('APPROVED', 'PAID') AND e.day BETWEEN :from AND :to) AS expenses"
                + " FROM users u LEFT JOIN staff_profiles sp ON sp.user_id = u.id LEFT JOIN org_units t ON t.id = sp.unit_id LEFT JOIN (SELECT s.rep_id, SUM(s.taxable) AS sales FROM " + SALES + " GROUP BY s.rep_id) sold ON sold.rep_id = u.id"
                + " LEFT JOIN (SELECT v.user_id, COUNT(*) AS visits, COUNT(v.doctor_id) AS doctor_visits, COUNT(*) FILTER (WHERE v.flags <> '') AS warnings, COUNT(*) FILTER (WHERE v.planned) AS planned_done FROM visits v WHERE v.day BETWEEN :from AND :to GROUP BY v.user_id) done ON done.user_id = u.id"
                + " WHERE (u.role IN ('ROLE_MR', 'ROLE_MANAGER') OR 'ROLE_MR' = ANY(string_to_array(u.extra_roles, ','))) AND " + Scope.staff("u.id") + " ORDER BY sales DESC, u.name", p);
    }
}
