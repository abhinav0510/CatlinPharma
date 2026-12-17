package com.pharmacms.backend.crm;

import com.pharmacms.backend.billing.CustomerController;
import com.pharmacms.backend.billing.StockController;
import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Sql;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/** First data of a new company, from a spreadsheet. Either every line is stored or none. Administrators only. */
@RestController
@RequestMapping("/api/import")
public class ImportController {
    private final Sql sql;
    private final StockController stock;
    private final CustomerController customers;
    private final TransactionTemplate transaction;

    public ImportController(Sql sql, StockController stock, CustomerController customers, PlatformTransactionManager manager) {
        this.sql = sql;
        this.stock = stock;
        this.customers = customers;
        this.transaction = new TransactionTemplate(manager);
    }

    @PostMapping("/{type}")
    public Map<String, Object> run(@PathVariable String type, @RequestBody List<Map<String, String>> rows) {
        Sql.oneOf(type, Set.of("products", "customers", "doctors"), "list");
        if (rows.isEmpty()) throw new IllegalArgumentException("The file has no lines");
        if (rows.size() > 5000) throw new IllegalArgumentException("Import 5000 lines at most at a time");
        List<String> errors = new ArrayList<>();
        // After a failed statement PostgreSQL refuses everything until it goes back to a savepoint, so every line gets its own
        transaction.executeWithoutResult(status -> {
            for (int i = 0; i < rows.size() && errors.size() < 50; i++) {
                String where = "Line " + (i + 2) + ": "; // line 1 holds the column names
                Map<String, String> row = rows.get(i);
                sql.run("SAVEPOINT line");
                try {
                    switch (type) {
                        case "products" -> product(row);
                        case "customers" -> customer(row);
                        default -> doctor(row);
                    }
                    sql.run("RELEASE SAVEPOINT line");
                } catch (IllegalArgumentException | IllegalStateException | NoSuchElementException e) {
                    sql.run("ROLLBACK TO SAVEPOINT line");
                    errors.add(where + e.getMessage());
                } catch (DataIntegrityViolationException e) {
                    sql.run("ROLLBACK TO SAVEPOINT line");
                    errors.add(where + "already exists, or a field is too long");
                }
            }
            if (!errors.isEmpty()) status.setRollbackOnly();
        });
        return Map.of("imported", errors.isEmpty() ? rows.size() : 0, "errors", errors);
    }

    private void product(Map<String, String> r) {
        String category = sql.need(r.get("category"), "category");
        long categoryId = sql.find("SELECT id FROM categories WHERE name = :n", "n", category).map(c -> c.id("id")).orElseGet(() ->
                sql.insert("categories", "name", category, "slug", category.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "")));
        String name = sql.need(r.get("name"), "name"), pack = sql.text(r.get("packSize"));
        if (sql.exists("SELECT id FROM products WHERE name = :n AND pack_size IS NOT DISTINCT FROM :p", "n", name, "p", pack)) throw new IllegalArgumentException(name + " already exists");
        long id = sql.insert("products", "name", name, "pack_size", pack, "category_id", categoryId, "description", sql.text(r.get("description")), "is_active", true, "is_featured", false);
        stock.updateTradeDetails(id, new StockController.TradeDetails(r.get("hsnCode"), number(r, "gstRate"), r.get("manufacturer"), r.get("barcode"), whole(r, "reorderLevel"),
                r.get("brand"), r.get("genericName"), r.get("dosageForm"), r.get("strength"), r.get("sku"), null, null, number(r, "mrp"), number(r, "ptr"), number(r, "pts"), false, null));
    }

    private void customer(Map<String, String> r) {
        String name = sql.need(r.get("name"), "name"), phone = sql.text(r.get("phone"));
        if (sql.exists("SELECT id FROM customers WHERE name = :n AND phone IS NOT DISTINCT FROM :p", "n", name, "p", phone)) throw new IllegalArgumentException(name + " already exists");
        customers.create(new CustomerController.Customer(null, name, upper(r.get("type")), phone, r.get("email"), r.get("address"), r.get("stateCode"), r.get("gstin"), r.get("drugLicense"),
                number(r, "creditLimit"), true, null, r.get("contactPerson"), r.get("city"), r.get("pincode"), day(r, "licenseExpiry"), unit(r.get("territory")), staff(r.get("repEmail")), null, null));
    }

    private void doctor(Map<String, String> r) {
        String grade = sql.text(upper(r.get("grade")));
        if (grade != null) Sql.oneOf(grade, Set.of("A", "B", "C"), "grade (A, B or C)");
        String name = sql.need(r.get("name"), "name"), city = sql.text(r.get("city"));
        if (sql.exists("SELECT id FROM doctors WHERE name = :n AND city IS NOT DISTINCT FROM :c", "n", name, "c", city)) throw new IllegalArgumentException(name + " already exists");
        sql.insert("doctors", "name", name, "speciality", sql.text(r.get("speciality")), "qualification", sql.text(r.get("qualification")), "registration_number", sql.text(r.get("registrationNumber")),
                "council", sql.text(r.get("council")), "grade", grade, "phone", sql.text(r.get("phone")), "email", sql.text(r.get("email")), "address", sql.text(r.get("address")), "city", city,
                "territory_id", unit(r.get("territory")), "assigned_rep_id", staff(r.get("repEmail")), "created_at", LocalDateTime.now());
    }

    private Long unit(String name) {
        if (sql.text(name) == null) return null;
        List<Row> found = sql.rows("SELECT id FROM org_units WHERE name = :n", "n", sql.text(name));
        if (found.size() != 1) throw new IllegalArgumentException("territory " + name + (found.isEmpty() ? " does not exist" : " is not unique"));
        return found.get(0).id("id");
    }

    private Long staff(String email) {
        return sql.text(email) == null ? null : sql.row("Account " + email, "SELECT id FROM users WHERE email = :e", "e", sql.text(email)).id("id");
    }

    private static String upper(String v) { return v == null ? "" : v.trim().toUpperCase(); }

    private static BigDecimal number(Map<String, String> r, String key) {
        String v = r.get(key);
        if (v == null || v.isBlank()) return null;
        try {
            return new BigDecimal(v.trim().replace(",", ""));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(key + " is not a number: " + v);
        }
    }

    private static Integer whole(Map<String, String> r, String key) {
        BigDecimal n = number(r, key);
        if (n == null) return null;
        try {
            return n.intValueExact();
        } catch (ArithmeticException e) {
            throw new IllegalArgumentException(key + " must be a whole number");
        }
    }

    private static LocalDate day(Map<String, String> r, String key) {
        String v = r.get(key);
        if (v == null || v.isBlank()) return null;
        try {
            return LocalDate.parse(v.trim());
        } catch (java.time.format.DateTimeParseException e) {
            throw new IllegalArgumentException(key + " must look like 2027-03-31");
        }
    }
}
