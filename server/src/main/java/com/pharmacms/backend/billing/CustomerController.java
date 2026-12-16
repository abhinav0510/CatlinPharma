package com.pharmacms.backend.billing;

import com.pharmacms.backend.core.Notifier;
import com.pharmacms.backend.core.Scope;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {
    public static final String GSTIN = "\\d{2}[A-Z]{5}\\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]";
    /** Buy from the company to sell on to shops: they get the stockist price. */
    public static final Set<String> STOCKISTS = Set.of("DISTRIBUTOR", "STOCKIST", "WHOLESALER", "CNF");
    public static final Set<String> TRADE_TYPES = Set.of("PHARMACY", "DISTRIBUTOR", "STOCKIST", "WHOLESALER", "CNF", "HOSPITAL", "CLINIC", "INSTITUTION");

    public record Customer(Long id, String name, String type, String phone, String email, String address, String stateCode,
                           String gstin, String drugLicense, BigDecimal creditLimit, Boolean isActive, BigDecimal outstanding,
                           String contactPerson, String city, String pincode, LocalDate licenseExpiry, Long territoryId, Long assignedRepId, Long suppliedById, String status) {
        public boolean stockist() { return STOCKISTS.contains(type); }
        boolean trade() { return !"PATIENT".equals(type); }
    }

    private final JdbcClient db;
    private final HtmlSanitizerService sanitizer;
    private final Scope scope;
    private final Notifier notifier;

    public CustomerController(JdbcClient db, HtmlSanitizerService sanitizer, Scope scope, Notifier notifier) {
        this.db = db;
        this.scope = scope;
        this.notifier = notifier;
        this.sanitizer = sanitizer;
    }

    /** Sales staff see the customers of their team and territory. */
    @GetMapping
    public List<Customer> list() {
        return db.sql("""
                SELECT c.*, (SELECT COALESCE(SUM(i.total - i.returned - i.paid), 0) FROM invoices i
                             WHERE i.customer_id = c.id AND i.status = 'ISSUED') AS outstanding
                FROM customers c WHERE\s""" + Scope.partner("c") + " ORDER BY c.name").params(scope.me().params()).query(Customer.class).list();
    }

    /** A customer entered by the sales staff waits for approval before anything can be invoiced. */
    @PostMapping
    @Transactional
    public Map<String, String> create(@RequestBody Customer c) {
        Scope.Me me = scope.me();
        List<Object> values = new ArrayList<>(values(c, LocalDateTime.now()));
        if (!me.office()) {
            if ("PATIENT".equals(c.type())) throw new IllegalArgumentException("Choose a trade customer type");
            values.set(CREDIT_LIMIT, BigDecimal.ZERO);
            if (c.assignedRepId() == null || !me.sees(c.assignedRepId())) values.set(REP, me.id());
        }
        values.add(me.id());
        values.add(me.office() ? "APPROVED" : "PENDING");
        db.sql("INSERT INTO customers (" + COLUMNS + ", created_at, user_id, status) VALUES (" + "?, ".repeat(COLUMNS.split(",").length + 2) + "?)").params(values).update();
        if (!me.office()) notifier.tellRole("ROLE_BILLING", me.id(), "New customer to approve: " + values.get(0), "/admin/approvals");
        return Map.of("message", "Saved");
    }

    @PutMapping("/{id}")
    public Map<String, String> update(@PathVariable long id, @RequestBody Customer c) {
        requireExists(id);
        if (Long.valueOf(id).equals(c.suppliedById())) throw new IllegalArgumentException("A customer cannot supply itself");
        db.sql("UPDATE customers SET " + COLUMNS.replace(",", " = ?,") + " = ? WHERE id = ?")
                .params(values(c, id)).update();
        return Map.of("message", "Saved");
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        requireExists(id);
        if (db.sql("SELECT COUNT(*) FROM invoices WHERE customer_id = ?").param(id).query(Long.class).single() > 0) {
            throw new IllegalStateException("This customer has invoices, which must be kept. Switch the customer to inactive instead.");
        }
        db.sql("DELETE FROM customers WHERE id = ?").param(id).update();
        return ResponseEntity.ok().build();
    }

    private static final String COLUMNS = "name, type, phone, email, address, state_code, gstin, drug_license, credit_limit, is_active, contact_person, city, pincode, license_expiry, territory_id, assigned_rep_id, supplied_by_id";
    private static final int CREDIT_LIMIT = 8, REP = 15; // positions in COLUMNS

    private List<Object> values(Customer c, Object last) {
        String name = text(c.name());
        if (name == null) throw new IllegalArgumentException("Name is required");
        if (c.type() == null || !(TRADE_TYPES.contains(c.type()) || c.type().equals("PATIENT"))) throw new IllegalArgumentException("Choose a customer type");
        if (c.suppliedById() != null) {
            String supplier = db.sql("SELECT type FROM customers WHERE id = ?").param(c.suppliedById()).query(String.class).optional().orElse("");
            if (!STOCKISTS.contains(supplier)) throw new IllegalArgumentException("The supplier must be a stockist, distributor, wholesaler or C&F agent");
        }
        String gstin = text(c.gstin());
        if (gstin != null) {
            gstin = gstin.toUpperCase();
            if (!gstin.matches(GSTIN)) throw new IllegalArgumentException("GSTIN is not valid");
        }
        String state = text(c.stateCode());
        if (state != null && !state.matches("\\d{2}")) throw new IllegalArgumentException("State is not valid");
        if (gstin != null) state = gstin.substring(0, 2); // the first two digits of a GSTIN are its state
        return Arrays.asList(name, c.type(), text(c.phone()), text(c.email()), text(c.address()), state, gstin, text(c.drugLicense()),
                Amounts.optional(c.creditLimit(), "Credit limit"), !Boolean.FALSE.equals(c.isActive()),
                text(c.contactPerson()), text(c.city()), text(c.pincode()), c.licenseExpiry(), c.territoryId(), c.assignedRepId(), c.suppliedById(), last);
    }

    private void requireExists(long id) {
        if (db.sql("SELECT COUNT(*) FROM customers WHERE id = ?").param(id).query(Long.class).single() == 0) {
            throw new NoSuchElementException("Customer not found");
        }
    }

    private String text(String value) {
        String clean = sanitizer.sanitizePlainText(value);
        return clean == null || clean.isBlank() ? null : clean;
    }
}
