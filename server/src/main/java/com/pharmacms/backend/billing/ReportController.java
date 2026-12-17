package com.pharmacms.backend.billing;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Reports for the owner and the accountant. Cancelled invoices are left out; returns are subtracted. */
@RestController
@RequestMapping("/api/reports")
public class ReportController {
    public record Totals(long documents, BigDecimal taxable, BigDecimal cgst, BigDecimal sgst, BigDecimal igst, BigDecimal total) {}
    public record TaxRow(String hsnCode, BigDecimal gstRate, long quantity, BigDecimal taxable, BigDecimal cgst, BigDecimal sgst, BigDecimal igst) {}
    public record ModeRow(String mode, BigDecimal amount) {}
    public record TopProduct(String productName, long quantity, BigDecimal taxable) {}
    public record Sales(Totals sales, Totals returns, BigDecimal margin, List<TaxRow> tax, List<ModeRow> payments, List<TopProduct> topProducts) {}
    public record RegisterRow(LocalDateTime createdAt, String number, String productName, String prescriptionType, String batchNumber, LocalDate expiryDate,
                              int quantity, int returnedQuantity, String patientName, String customerName, String customerAddress,
                              String customerDrugLicense, String prescriber) {}
    public record StockValue(long units, BigDecimal cost, BigDecimal mrpValue) {}

    /** Sold lines minus returned lines. A return counts in the period in which it happened; goods that were not restocked stay a cost. */
    private static final String NET_LINES = """
            (SELECT it.hsn_code, it.gst_rate, it.product_name, it.quantity, it.taxable, it.cgst, it.sgst, it.igst, it.quantity * it.purchase_price AS cost
               FROM invoice_items it JOIN invoices i ON i.id = it.invoice_id
              WHERE i.status = 'ISSUED' AND i.created_at >= :from AND i.created_at < :to
             UNION ALL
             SELECT it.hsn_code, it.gst_rate, it.product_name, -cni.quantity, -cni.taxable, -cni.cgst, -cni.sgst, -cni.igst,
                    CASE WHEN cn.restocked THEN -cni.quantity * it.purchase_price ELSE 0 END
               FROM credit_note_items cni JOIN credit_notes cn ON cn.id = cni.credit_note_id JOIN invoice_items it ON it.id = cni.invoice_item_id
              WHERE cn.created_at >= :from AND cn.created_at < :to) net_lines""";
    private static final String TOTALS = "SELECT COUNT(*) AS documents, COALESCE(SUM(taxable),0) AS taxable, COALESCE(SUM(cgst),0) AS cgst, "
            + "COALESCE(SUM(sgst),0) AS sgst, COALESCE(SUM(igst),0) AS igst, COALESCE(SUM(total),0) AS total FROM ";

    private final JdbcClient db;

    public ReportController(JdbcClient db) {
        this.db = db;
    }

    @GetMapping("/sales")
    public Sales sales(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return new Sales(
                period(TOTALS + "invoices WHERE status = 'ISSUED' AND created_at >= :from AND created_at < :to", from, to).query(Totals.class).single(),
                period(TOTALS + "credit_notes WHERE created_at >= :from AND created_at < :to", from, to).query(Totals.class).single(),
                period("SELECT COALESCE(SUM(taxable - cost), 0) FROM " + NET_LINES, from, to).query(BigDecimal.class).single(),
                period("SELECT hsn_code, gst_rate, SUM(quantity) AS quantity, SUM(taxable) AS taxable, SUM(cgst) AS cgst, SUM(sgst) AS sgst, SUM(igst) AS igst FROM "
                        + NET_LINES + " GROUP BY hsn_code, gst_rate ORDER BY hsn_code, gst_rate", from, to).query(TaxRow.class).list(),
                period("SELECT mode, SUM(amount) AS amount FROM payments WHERE created_at >= :from AND created_at < :to GROUP BY mode ORDER BY mode", from, to).query(ModeRow.class).list(),
                period("SELECT product_name, SUM(quantity) AS quantity, SUM(taxable) AS taxable FROM " + NET_LINES
                        + " GROUP BY product_name ORDER BY SUM(taxable) DESC LIMIT 10", from, to).query(TopProduct.class).list());
    }

    /** Sales of prescription medicines with patient and doctor, for the prescription and Schedule H1 registers. */
    @GetMapping("/prescription-register")
    public List<RegisterRow> register(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return period("""
                SELECT i.created_at, i.number, it.product_name, it.prescription_type, it.batch_number, it.expiry_date, it.quantity, it.returned_quantity,
                       i.patient_name, i.customer_name, i.customer_address, i.customer_drug_license, i.prescriber
                FROM invoice_items it JOIN invoices i ON i.id = it.invoice_id
                WHERE i.status = 'ISSUED' AND it.prescription_type IS NOT NULL AND it.prescription_type <> 'OTC'
                  AND i.created_at >= :from AND i.created_at < :to ORDER BY i.id, it.id""", from, to).query(RegisterRow.class).list();
    }

    @GetMapping("/stock-value")
    public StockValue stockValue() {
        return db.sql("SELECT COALESCE(SUM(quantity),0) AS units, COALESCE(SUM(quantity * purchase_price),0) AS cost, COALESCE(SUM(quantity * mrp),0) AS mrp_value FROM stock_batches")
                .query(StockValue.class).single();
    }

    private JdbcClient.StatementSpec period(String sql, LocalDate from, LocalDate to) {
        return db.sql(sql).param("from", from.atStartOfDay()).param("to", to.plusDays(1).atStartOfDay());
    }
}
