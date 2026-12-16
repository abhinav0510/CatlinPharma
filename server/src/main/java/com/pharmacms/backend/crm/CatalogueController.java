package com.pharmacms.backend.crm;

import com.pharmacms.backend.core.Row;
import com.pharmacms.backend.core.Sql;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Products as the sales staff needs them: prices and what can be delivered, without purchase prices. */
@RestController
public class CatalogueController {
    private final Sql sql;

    public CatalogueController(Sql sql) {
        this.sql = sql;
    }

    @GetMapping("/api/catalogue")
    public List<Row> list() {
        List<Row> products = sql.rows("""
                SELECT p.id, p.name, p.brand, p.generic_name, p.dosage_form, p.strength, p.pack_size, p.sku, p.barcode, p.prescription_type, p.mrp, p.ptr, p.pts, p.gst_rate,
                  p.division_id, p.variant_of_id, p.sample_allowed,
                  (SELECT COALESCE(SUM(b.quantity), 0) FROM stock_batches b WHERE b.product_id = p.id AND b.expiry_date >= :today AND b.blocked_reason IS NULL) AS available
                FROM products p WHERE p.is_active ORDER BY p.name""", "today", LocalDate.now());
        List<Row> packs = sql.rows("SELECT * FROM product_packs ORDER BY units");
        products.forEach(p -> p.put("packs", packs.stream().filter(k -> k.id("productId").equals(p.id("id"))).toList()));
        return products;
    }
}
