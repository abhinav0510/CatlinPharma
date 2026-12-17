package com.pharmacms.backend.billing;

import com.pharmacms.backend.service.HtmlSanitizerService;
import com.pharmacms.backend.core.Sql;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/stock")
public class StockController {
    /** Manual changes; the value says whether the reason may also add stock. */
    private static final Map<String, Boolean> REASONS = Map.of("DAMAGED", false, "EXPIRED", false, "RETURNED_TO_SUPPLIER", false, "COUNT_CORRECTION", true);

    public record ProductStock(Long id, String name, String packSize, Boolean isActive, String prescriptionType, String hsnCode,
                               BigDecimal gstRate, String manufacturer, String barcode, int reorderLevel, long available,
                               String brand, String genericName, String dosageForm, String strength, String sku, Long divisionId, Long variantOfId,
                               BigDecimal mrp, BigDecimal ptr, BigDecimal pts, Boolean sampleAllowed) {}
    public record Pack(Long productId, String name, Integer units, String barcode) {}
    public record Warehouse(Long id, String name, String address) {}
    public record Transfer(Long toWarehouseId, Integer quantity, String note) {}
    public record TradeDetails(String hsnCode, BigDecimal gstRate, String manufacturer, String barcode, Integer reorderLevel,
                               String brand, String genericName, String dosageForm, String strength, String sku, Long divisionId, Long variantOfId,
                               BigDecimal mrp, BigDecimal ptr, BigDecimal pts, Boolean sampleAllowed, List<Pack> packs) {}
    public record Receipt(Long productId, String batchNumber, LocalDate expiryDate, Integer quantity, BigDecimal mrp,
                          BigDecimal purchasePrice, BigDecimal tradePrice, BigDecimal stockistPrice, String supplier, String supplierInvoice, Long warehouseId) {}
    public record Adjustment(Integer change, String reason, String note) {}
    public record Movement(Long id, LocalDateTime createdAt, String productName, String batchNumber, int changeQty, int balance,
                           String reason, String supplier, String reference, String note, String createdBy, String warehouse) {}

    private final JdbcClient db;
    private final StockService stock;
    private final HtmlSanitizerService sanitizer;

    public StockController(JdbcClient db, StockService stock, HtmlSanitizerService sanitizer) {
        this.db = db;
        this.stock = stock;
        this.sanitizer = sanitizer;
    }

    /** available = units that may still be sold (expired and blocked batches do not count) */
    @GetMapping("/products")
    public List<ProductStock> products() {
        return db.sql("""
                SELECT p.*,
                  (SELECT COALESCE(SUM(b.quantity), 0) FROM stock_batches b WHERE b.product_id = p.id AND b.expiry_date >= ? AND b.blocked_reason IS NULL) AS available
                FROM products p ORDER BY p.name""").param(LocalDate.now()).query(ProductStock.class).list();
    }

    @GetMapping("/packs")
    public List<Pack> packs() {
        return db.sql("SELECT * FROM product_packs ORDER BY units").query(Pack.class).list();
    }

    @PutMapping("/products/{id}")
    @Transactional
    public Map<String, String> updateTradeDetails(@PathVariable long id, @RequestBody TradeDetails d) {
        String hsn = text(d.hsnCode());
        if (hsn != null && !hsn.matches("\\d{4}(\\d{2}){0,2}")) throw new IllegalArgumentException("HSN code must have 4, 6 or 8 digits");
        if (d.gstRate() != null && (d.gstRate().signum() < 0 || d.gstRate().compareTo(BigDecimal.valueOf(40)) > 0)) {
            throw new IllegalArgumentException("GST rate must be between 0 and 40");
        }
        int reorder = d.reorderLevel() == null ? 0 : d.reorderLevel();
        if (reorder < 0) throw new IllegalArgumentException("Reorder level cannot be negative");
        requireProduct(id);
        if (d.mrp() != null || d.ptr() != null || d.pts() != null) StockService.prices(d.mrp(), d.ptr(), d.pts()); // checks them
        if (Long.valueOf(id).equals(d.variantOfId())) throw new IllegalArgumentException("A product cannot be a variant of itself");
        db.sql("UPDATE products SET hsn_code = ?, gst_rate = ?, manufacturer = ?, barcode = ?, reorder_level = ?, brand = ?, generic_name = ?, dosage_form = ?, strength = ?, sku = ?, division_id = ?, variant_of_id = ?, mrp = ?, ptr = ?, pts = ?, sample_allowed = ? WHERE id = ?")
                .params(Arrays.asList(hsn, d.gstRate(), text(d.manufacturer()), text(d.barcode()), reorder, text(d.brand()), text(d.genericName()), text(d.dosageForm()), text(d.strength()), text(d.sku()),
                        d.divisionId(), d.variantOfId(), d.mrp(), d.ptr(), d.pts(), Boolean.TRUE.equals(d.sampleAllowed()), id)).update();
        if (d.packs() != null) {
            db.sql("DELETE FROM product_packs WHERE product_id = ?").param(id).update();
            for (Pack p : d.packs()) {
                if (text(p.name()) == null || p.units() == null || p.units() < 2 || p.units() > 100_000) throw new IllegalArgumentException("A larger pack needs a name and the number of single packs in it");
                db.sql("INSERT INTO product_packs (product_id, name, units, barcode) VALUES (?, ?, ?, ?)").params(Arrays.asList(id, text(p.name()), p.units(), text(p.barcode()))).update();
            }
        }
        return Map.of("message", "Saved");
    }

    @GetMapping("/batches")
    public List<StockService.Batch> batches() {
        return db.sql("SELECT * FROM stock_batches WHERE quantity > 0 ORDER BY expiry_date, id").query(StockService.Batch.class).list();
    }

    /** Goods received. The same batch arriving again adds to it, as long as its printed data is the same. */
    @PostMapping("/batches")
    @Transactional
    public Map<String, Object> receive(@RequestBody Receipt r, Authentication auth) {
        String number = text(r.batchNumber());
        if (r.productId() == null) throw new IllegalArgumentException("Product is required");
        if (number == null) throw new IllegalArgumentException("Batch number is required");
        if (r.expiryDate() == null) throw new IllegalArgumentException("Expiry date is required");
        if (r.expiryDate().isBefore(LocalDate.now())) throw new IllegalArgumentException("This batch has already expired");
        if (r.quantity() == null || r.quantity() <= 0) throw new IllegalArgumentException("Quantity must be more than 0");
        StockService.Prices prices = StockService.prices(r.mrp(), r.tradePrice(), r.stockistPrice());
        BigDecimal purchase = Amounts.optional(r.purchasePrice(), "Purchase price");
        requireProduct(r.productId());
        long batchId = stock.batchFor(r.productId(), number.toUpperCase(), r.expiryDate(), prices, purchase, r.warehouseId() == null ? 1 : r.warehouseId());
        stock.move(batchId, r.quantity(), "RECEIVED", text(r.supplier()), text(r.supplierInvoice()), null, auth.getName());
        return Map.of("id", batchId);
    }

    @PostMapping("/batches/{id}/adjust")
    public Map<String, String> adjust(@PathVariable long id, @RequestBody Adjustment a, Authentication auth) {
        Boolean mayAdd = a.reason() == null ? null : REASONS.get(a.reason());
        if (mayAdd == null) throw new IllegalArgumentException("Choose a reason");
        if (a.change() == null || a.change() == 0) throw new IllegalArgumentException("Enter the quantity");
        if (!mayAdd && a.change() > 0) throw new IllegalArgumentException("This reason can only reduce the stock");
        stock.move(id, a.change(), a.reason(), null, null, text(a.note()), auth.getName());
        return Map.of("message", "Saved");
    }

    @PostMapping("/batches/{id}/transfer")
    public Map<String, String> transfer(@PathVariable long id, @RequestBody Transfer t, Authentication auth) {
        if (t.toWarehouseId() == null || t.quantity() == null) throw new IllegalArgumentException("Choose the warehouse and the quantity");
        stock.transfer(id, t.toWarehouseId(), t.quantity(), text(t.note()), auth.getName());
        return Map.of("message", "Saved");
    }

    @GetMapping("/warehouses")
    public List<Warehouse> warehouses() {
        return db.sql("SELECT * FROM warehouses ORDER BY id").query(Warehouse.class).list();
    }

    @PostMapping("/warehouses")
    public Map<String, String> saveWarehouse(@RequestBody Warehouse w) {
        if (text(w.name()) == null) throw new IllegalArgumentException("Name is required");
        if (w.id() == null) db.sql("INSERT INTO warehouses (name, address) VALUES (?, ?)").params(Arrays.asList(text(w.name()), text(w.address()))).update();
        else db.sql("UPDATE warehouses SET name = ?, address = ? WHERE id = ?").params(Arrays.asList(text(w.name()), text(w.address()), w.id())).update();
        return Map.of("message", "Saved");
    }

    /** Newest 500 of the period. q searches product, batch and reference. */
    @GetMapping("/movements")
    public List<Movement> movements(@RequestParam LocalDate from, @RequestParam LocalDate to, @RequestParam(defaultValue = "") String q) {
        return db.sql("""
                SELECT m.*, p.name AS product_name, b.batch_number, w.name AS warehouse FROM stock_movements m
                JOIN stock_batches b ON b.id = m.batch_id JOIN warehouses w ON w.id = b.warehouse_id JOIN products p ON p.id = b.product_id
                WHERE m.created_at >= :from AND m.created_at < :to AND (:q = '%%' OR p.name ILIKE :q OR b.batch_number ILIKE :q OR m.reference ILIKE :q)
                ORDER BY m.id DESC LIMIT 500""")
                .param("from", from.atStartOfDay()).param("to", to.plusDays(1).atStartOfDay()).param("q", Sql.like(q)).query(Movement.class).list();
    }

    private void requireProduct(long id) {
        if (db.sql("SELECT COUNT(*) FROM products WHERE id = ?").param(id).query(Long.class).single() == 0) {
            throw new NoSuchElementException("Product not found");
        }
    }

    private String text(String value) {
        String clean = sanitizer.sanitizePlainText(value);
        return clean == null || clean.isBlank() ? null : clean;
    }
}
