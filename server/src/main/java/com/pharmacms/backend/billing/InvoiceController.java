package com.pharmacms.backend.billing;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {
    public record Cancellation(String reason, String refundMode) {}

    private final JdbcClient db;
    private final InvoiceService invoices;

    public InvoiceController(JdbcClient db, InvoiceService invoices) {
        this.db = db;
        this.invoices = invoices;
    }

    /** Newest 500 that match. q searches number, customer and phone. */
    @GetMapping
    public List<InvoiceService.Invoice> list(@RequestParam LocalDate from, @RequestParam LocalDate to,
                                             @RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "false") boolean unpaid) {
        String like = "%" + q.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
        return db.sql("""
                SELECT * FROM invoices WHERE created_at >= :from AND created_at < :to
                  AND (number LIKE :q OR customer_name LIKE :q OR customer_phone LIKE :q)
                  AND (:unpaid = FALSE OR (status = 'ISSUED' AND total - returned - paid > 0))
                ORDER BY id DESC LIMIT 500""")
                .param("from", from.atStartOfDay()).param("to", to.plusDays(1).atStartOfDay()).param("q", like).param("unpaid", unpaid)
                .query(InvoiceService.Invoice.class).list();
    }

    @GetMapping("/{id}")
    public Map<String, Object> get(@PathVariable long id) {
        return invoices.details(id);
    }

    @PostMapping
    public Map<String, Long> create(@RequestBody InvoiceService.InvoiceRequest request, Authentication auth) {
        return Map.of("id", invoices.create(request, auth.getName()));
    }

    @PostMapping("/{id}/payments")
    public Map<String, Object> pay(@PathVariable long id, @RequestBody InvoiceService.PaymentRequest payment, Authentication auth) {
        invoices.pay(id, payment, auth.getName());
        return invoices.details(id);
    }

    @PostMapping("/{id}/returns")
    public Map<String, Object> returnItems(@PathVariable long id, @RequestBody InvoiceService.ReturnRequest request, Authentication auth) {
        invoices.returnItems(id, request, auth.getName());
        return invoices.details(id);
    }

    /** Admins only (see SecurityConfig). */
    @PostMapping("/{id}/cancel")
    public Map<String, Object> cancel(@PathVariable long id, @RequestBody Cancellation request, Authentication auth) {
        invoices.cancel(id, request.reason(), request.refundMode(), auth.getName());
        return invoices.details(id);
    }
}
