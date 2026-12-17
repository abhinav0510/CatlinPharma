package com.pharmacms.backend.promo;

import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Sql;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

/**
 * Free samples as allowed by clause 5.1 of UCPMP 2024: only to a person qualified to prescribe, at most twelve packs of a
 * product per person and year, never hypnotics, sedatives or tranquillisers, and with a record of product, name, quantity and date.
 */
@Component
public class SampleRules {
    static final int PACKS_PER_YEAR = 12;
    /** What a representative still holds of a dispatch */
    static final String LEFT = "(r.quantity - r.returned_quantity - (SELECT COALESCE(SUM(s.quantity), 0) FROM sample_distributions s WHERE s.request_id = r.id))";

    private final Sql sql;

    public SampleRules(Sql sql) {
        this.sql = sql;
    }

    public List<Row> balances(long userId) {
        return sql.rows("SELECT r.id, p.name AS product, r.product_id, b.batch_number, b.expiry_date, " + LEFT + " AS remaining FROM sample_requests r JOIN products p ON p.id = r.product_id JOIN stock_batches b ON b.id = r.batch_id"
                + " WHERE r.user_id = :u AND r.status = 'RECEIVED' AND b.expiry_date >= :today AND b.blocked_reason IS NULL AND " + LEFT + " > 0 ORDER BY b.expiry_date", "u", userId, "today", LocalDate.now());
    }

    /** Must run inside the transaction of the visit. */
    public void give(long userId, long visitId, Long doctorId, LocalDate day, Long requestId, Integer quantity) {
        if (doctorId == null) throw new IllegalArgumentException("Samples may only be given to a doctor");
        if (quantity == null || quantity <= 0) throw new IllegalArgumentException("Enter the number of sample packs");
        // Locked first: two visits cannot count the same doctor's packs, or use the same stock, at the same time
        Row doctor = sql.row("Doctor", "SELECT name, registration_number, address FROM doctors WHERE id = :id FOR UPDATE", "id", doctorId);
        Row r = sql.row("Samples", "SELECT r.id, r.product_id, r.status, r.quantity, r.returned_quantity, b.batch_number, b.expiry_date, b.blocked_reason, p.name, p.sample_allowed FROM sample_requests r"
                + " JOIN stock_batches b ON b.id = r.batch_id JOIN products p ON p.id = r.product_id WHERE r.id = :id AND r.user_id = :u FOR UPDATE", "id", Sql.need(requestId, "Sample"), "u", userId);
        if (doctor.str("registrationNumber") == null || doctor.str("address") == null) throw new IllegalStateException("Enter the registration number and the address of " + doctor.str("name") + " before you give samples");
        if (!"RECEIVED".equals(r.str("status"))) throw new IllegalStateException("These samples were not received yet");
        if (!r.yes("sampleAllowed")) throw new IllegalStateException(r.str("name") + " may not be given as a sample");
        if (r.str("blockedReason") != null) throw new IllegalStateException("Batch " + r.str("batchNumber") + " is recalled. Return the samples.");
        if (r.day("expiryDate").isBefore(day)) throw new IllegalStateException("Batch " + r.str("batchNumber") + " has expired");
        int given = sql.value(Integer.class, "SELECT COALESCE(SUM(quantity), 0) FROM sample_distributions WHERE request_id = :id", "id", requestId);
        int left = r.num("quantity") - r.num("returnedQuantity") - given;
        if (quantity > left) throw new IllegalStateException("Only " + left + " sample packs of " + r.str("name") + " are left");
        int year = sql.value(Integer.class, "SELECT COALESCE(SUM(s.quantity), 0) FROM sample_distributions s JOIN sample_requests q ON q.id = s.request_id WHERE s.doctor_id = :d AND q.product_id = :p AND s.day > :since",
                "d", doctorId, "p", r.id("productId"), "since", day.minusYears(1));
        if (year + quantity > PACKS_PER_YEAR) {
            throw new IllegalStateException(doctor.str("name") + " already received " + year + " packs of " + r.str("name") + " within a year. The marketing code (UCPMP 2024) allows " + PACKS_PER_YEAR + ".");
        }
        sql.insert("sample_distributions", "request_id", requestId, "visit_id", visitId, "doctor_id", doctorId, "day", day, "quantity", quantity);
    }
}
