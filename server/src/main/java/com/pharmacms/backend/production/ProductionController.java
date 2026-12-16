package com.pharmacms.backend.production;

import com.pharmacms.backend.billing.StockService;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Factory side: material lots, production batches, quality decisions and recalls.
 * Material: quarantine -> approved or rejected. Batch: in production -> waiting for quality -> released or rejected.
 * Only a released batch reaches the stock that can be sold, and nobody may approve their own work.
 */
@RestController
@RequestMapping("/api/production")
public class ProductionController {
    private static final Set<String> MATERIAL_TYPES = Set.of("RAW", "PACKING");
    private static final Set<String> UNITS = Set.of("kg", "g", "mg", "L", "ml", "pcs");
    private static final BigDecimal MAX_QUANTITY = new BigDecimal("99999999");

    public record Product(Long id, String name, String packSize) {}
    public record Material(Long id, String name, String type, String unit, BigDecimal reorderLevel, BigDecimal available) {}
    public record Lot(Long id, Long materialId, String materialName, String unit, String lotNumber, String supplier, String supplierInvoice, LocalDate expiryDate,
                      BigDecimal receivedQuantity, BigDecimal quantity, BigDecimal unitCost, String status, String receivedBy, LocalDateTime receivedAt,
                      String testReference, String decisionNote, String decidedBy, LocalDateTime decidedAt) {}
    public record Batch(Long id, Long productId, String productName, String batchNumber, LocalDate mfgDate, LocalDate expiryDate, int plannedQuantity,
                        Integer producedQuantity, BigDecimal mrp, BigDecimal tradePrice, BigDecimal stockistPrice, String status, String startedBy,
                        LocalDateTime startedAt, String finishedBy, LocalDateTime finishedAt, String productionNote, String testReference,
                        String decisionNote, String decidedBy, LocalDateTime decidedAt) {}
    public record Used(Long id, Long lotId, String materialName, String unit, String lotNumber, String supplier, BigDecimal quantity, BigDecimal unitCost,
                       String issuedBy, LocalDateTime issuedAt) {}
    public record Sale(String number, LocalDateTime createdAt, String customerName, String customerPhone, String customerAddress, int quantity, int returnedQuantity) {}

    public record Issue(Long lotId, BigDecimal quantity) {}
    public record NewBatch(Long productId, String batchNumber, LocalDate mfgDate, LocalDate expiryDate, Integer plannedQuantity,
                           BigDecimal mrp, BigDecimal tradePrice, BigDecimal stockistPrice, List<Issue> materials) {}
    public record Output(Integer quantity, String note) {}
    public record Decision(Boolean approved, String reference, String note) {}
    public record Block(String reason) {}

    private static final String LOTS = "SELECT l.*, m.name AS material_name, m.unit FROM material_lots l JOIN materials m ON m.id = l.material_id ";
    private static final String BATCHES = "SELECT b.*, p.name AS product_name FROM production_batches b JOIN products p ON p.id = b.product_id ";

    private final JdbcClient db;
    private final StockService stock;
    private final HtmlSanitizerService sanitizer;
    private final com.pharmacms.backend.core.Sql sql;

    public ProductionController(JdbcClient db, StockService stock, HtmlSanitizerService sanitizer, com.pharmacms.backend.core.Sql sql) {
        this.sql = sql;
        this.db = db;
        this.stock = stock;
        this.sanitizer = sanitizer;
    }

    @GetMapping
    public Map<String, Object> overview() {
        Map<String, Object> all = new LinkedHashMap<>();
        all.put("products", db.sql("SELECT id, name, pack_size FROM products ORDER BY name").query(Product.class).list());
        all.put("materials", db.sql("""
                SELECT m.*, (SELECT COALESCE(SUM(l.quantity), 0) FROM material_lots l WHERE l.material_id = m.id AND l.status = 'APPROVED'
                             AND (l.expiry_date IS NULL OR l.expiry_date >= ?)) AS available
                FROM materials m ORDER BY m.name""").param(LocalDate.now()).query(Material.class).list());
        all.put("lots", db.sql(LOTS + "ORDER BY l.id DESC LIMIT 500").query(Lot.class).list());
        // Everything that can be issued, however old, with the first to expire on top
        all.put("usableLots", db.sql(LOTS + "WHERE l.status = 'APPROVED' AND l.quantity > 0 AND (l.expiry_date IS NULL OR l.expiry_date >= ?) ORDER BY l.expiry_date IS NULL, l.expiry_date, l.id")
                .param(LocalDate.now()).query(Lot.class).list());
        all.put("batches", db.sql(BATCHES + "ORDER BY b.id DESC LIMIT 500").query(Batch.class).list());
        return all;
    }

    // ---- materials ----

    @PostMapping("/materials")
    public Map<String, String> addMaterial(@RequestBody Material m) {
        String name = required(m.name(), "Name");
        if (m.type() == null || !MATERIAL_TYPES.contains(m.type())) throw new IllegalArgumentException("Choose raw or packing material");
        if (m.unit() == null || !UNITS.contains(m.unit())) throw new IllegalArgumentException("Choose a unit");
        if (db.sql("SELECT COUNT(*) FROM materials WHERE name = ?").param(name).query(Long.class).single() > 0) {
            throw new IllegalStateException(name + " already exists");
        }
        db.sql("INSERT INTO materials (name, type, unit, reorder_level) VALUES (?, ?, ?, ?)")
                .params(name, m.type(), m.unit(), m.reorderLevel() == null ? BigDecimal.ZERO : quantity(m.reorderLevel(), true)).update();
        return Map.of("message", "Saved");
    }

    @PostMapping("/lots")
    public Map<String, String> receiveLot(@RequestBody Lot lot, Authentication auth) {
        if (lot.materialId() == null) throw new IllegalArgumentException("Material is required");
        if (db.sql("SELECT COUNT(*) FROM materials WHERE id = ?").param(lot.materialId()).query(Long.class).single() == 0) {
            throw new NoSuchElementException("Material not found");
        }
        String number = required(lot.lotNumber(), "Lot number").toUpperCase();
        String supplier = required(lot.supplier(), "Supplier");
        if (lot.expiryDate() != null && lot.expiryDate().isBefore(LocalDate.now())) throw new IllegalArgumentException("This lot has already expired");
        BigDecimal quantity = quantity(lot.receivedQuantity(), false);
        BigDecimal cost = StockService.price(lot.unitCost(), "Cost");
        if (db.sql("SELECT COUNT(*) FROM material_lots WHERE material_id = ? AND supplier = ? AND lot_number = ?")
                .params(lot.materialId(), supplier, number).query(Long.class).single() > 0) {
            throw new IllegalStateException("Lot " + number + " of this supplier is already recorded. Give a second delivery its own number, e.g. " + number + "-2, so it is tested separately.");
        }
        db.sql("INSERT INTO material_lots (material_id, lot_number, supplier, supplier_invoice, expiry_date, received_quantity, quantity, unit_cost, received_by, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(Arrays.asList(lot.materialId(), number, supplier, text(lot.supplierInvoice()), lot.expiryDate(), quantity, quantity,
                        cost == null ? BigDecimal.ZERO : cost, auth.getName(), LocalDateTime.now())).update();
        return Map.of("message", "Saved");
    }

    /** Quality only (see SecurityConfig). */
    @PostMapping("/lots/{id}/decision")
    @Transactional
    public Map<String, String> decideLot(@PathVariable long id, @RequestBody Decision d, Authentication auth) {
        Lot lot = lockLot(id);
        if (!"QUARANTINE".equals(lot.status())) throw new IllegalStateException("This lot has already been decided");
        checkDecision(d, auth, lot.receivedBy());
        db.sql("UPDATE material_lots SET status = ?, test_reference = ?, decision_note = ?, decided_by = ?, decided_at = ? WHERE id = ?")
                .params(Arrays.asList(d.approved() ? "APPROVED" : "REJECTED", text(d.reference()), text(d.note()), auth.getName(), LocalDateTime.now(), id)).update();
        return Map.of("message", "Saved");
    }

    // ---- production batches ----

    @GetMapping("/batches/{id}")
    public Map<String, Object> batch(@PathVariable long id) {
        Batch batch = db.sql(BATCHES + "WHERE b.id = ?").param(id).query(Batch.class).optional().orElseThrow(() -> new NoSuchElementException("Batch not found"));
        return Map.of("batch", batch, "materials", used(id));
    }

    @PostMapping("/batches")
    @Transactional
    public Map<String, Long> start(@RequestBody NewBatch b, Authentication auth) {
        if (b.productId() == null) throw new IllegalArgumentException("Product is required");
        String number = required(b.batchNumber(), "Batch number").toUpperCase();
        if (b.mfgDate() == null || b.expiryDate() == null) throw new IllegalArgumentException("Manufacturing and expiry date are required");
        if (b.mfgDate().isAfter(LocalDate.now())) throw new IllegalArgumentException("The manufacturing date cannot be in the future");
        if (!b.expiryDate().isAfter(b.mfgDate()) || b.expiryDate().isBefore(LocalDate.now())) throw new IllegalArgumentException("The expiry date is not valid");
        if (b.plannedQuantity() == null || b.plannedQuantity() <= 0 || b.plannedQuantity() > 100_000_000) throw new IllegalArgumentException("Enter the planned quantity");
        StockService.Prices prices = StockService.prices(b.mrp(), b.tradePrice(), b.stockistPrice());
        if (db.sql("SELECT COUNT(*) FROM products WHERE id = ?").param(b.productId()).query(Long.class).single() == 0) throw new NoSuchElementException("Product not found");
        if (db.sql("SELECT (SELECT COUNT(*) FROM production_batches WHERE product_id = ? AND batch_number = ?) + (SELECT COUNT(*) FROM stock_batches WHERE product_id = ? AND batch_number = ?)")
                .params(b.productId(), number, b.productId(), number).query(Long.class).single() > 0) {
            throw new IllegalStateException("Batch number " + number + " is already used for this product");
        }
        db.sql("INSERT INTO production_batches (product_id, batch_number, mfg_date, expiry_date, planned_quantity, mrp, trade_price, stockist_price, started_by, started_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(Arrays.asList(b.productId(), number, b.mfgDate(), b.expiryDate(), b.plannedQuantity(), prices.mrp(), prices.trade(), prices.stockist(), auth.getName(), LocalDateTime.now())).update();
        long id = db.sql("SELECT id FROM production_batches WHERE product_id = ? AND batch_number = ?").params(b.productId(), number).query(Long.class).single();
        issue(id, b.materials(), auth);
        return Map.of("id", id);
    }

    /** More material for a running batch. */
    @PostMapping("/batches/{id}/materials")
    @Transactional
    public Map<String, String> addMaterials(@PathVariable long id, @RequestBody List<Issue> materials, Authentication auth) {
        lockBatch(id, "IN_PRODUCTION");
        issue(id, materials, auth);
        return Map.of("message", "Saved");
    }

    @PostMapping("/batches/{id}/output")
    @Transactional
    public Map<String, String> finish(@PathVariable long id, @RequestBody Output output, Authentication auth) {
        lockBatch(id, "IN_PRODUCTION");
        if (output.quantity() == null || output.quantity() <= 0 || output.quantity() > 100_000_000) throw new IllegalArgumentException("Enter the quantity that was produced");
        if (used(id).isEmpty()) throw new IllegalStateException("No material has been issued to this batch");
        db.sql("UPDATE production_batches SET status = 'QC_PENDING', produced_quantity = ?, production_note = ?, finished_by = ?, finished_at = ? WHERE id = ?")
                .params(Arrays.asList(output.quantity(), text(output.note()), auth.getName(), LocalDateTime.now(), id)).update();
        return Map.of("message", "Saved");
    }

    /** Quality only (see SecurityConfig). A released batch goes into the stock at its material cost. */
    @PostMapping("/batches/{id}/decision")
    @Transactional
    public Map<String, String> decideBatch(@PathVariable long id, @RequestBody Decision d, Authentication auth) {
        Batch batch = lockBatch(id, "QC_PENDING");
        checkDecision(d, auth, batch.startedBy(), batch.finishedBy());
        if (d.approved()) {
            if (batch.expiryDate().isBefore(LocalDate.now())) throw new IllegalStateException("This batch has already expired");
            BigDecimal cost = used(id).stream().map(u -> u.quantity().multiply(u.unitCost())).reduce(BigDecimal.ZERO, BigDecimal::add)
                    .divide(BigDecimal.valueOf(batch.producedQuantity()), 2, RoundingMode.HALF_UP);
            long stockId = stock.batchFor(batch.productId(), batch.batchNumber(), batch.expiryDate(),
                    new StockService.Prices(batch.mrp(), batch.tradePrice(), batch.stockistPrice()), cost, 1);
            stock.move(stockId, batch.producedQuantity(), "PRODUCED", null, text(d.reference()), null, auth.getName());
        }
        db.sql("UPDATE production_batches SET status = ?, test_reference = ?, decision_note = ?, decided_by = ?, decided_at = ? WHERE id = ?")
                .params(Arrays.asList(d.approved() ? "RELEASED" : "REJECTED", text(d.reference()), text(d.note()), auth.getName(), LocalDateTime.now(), id)).update();
        return Map.of("message", "Saved");
    }

    // ---- recall ----

    /** Everyone who bought a batch. Works for sold-out batches and for bought-in goods as well. */
    @GetMapping("/recall")
    public List<Map<String, Object>> findForRecall(@RequestParam String batch) {
        return db.sql("SELECT * FROM stock_batches WHERE batch_number = ?").param(batch.trim().toUpperCase()).query(StockService.Batch.class).list().stream().map(b -> {
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("batch", b);
            result.put("productName", db.sql("SELECT name FROM products WHERE id = ?").param(b.productId()).query(String.class).single());
            result.put("sales", db.sql("""
                    SELECT i.number, i.created_at, i.customer_name, i.customer_phone, i.customer_address, it.quantity, it.returned_quantity
                    FROM invoice_items it JOIN invoices i ON i.id = it.invoice_id WHERE it.batch_id = ? AND i.status = 'ISSUED' ORDER BY i.id""")
                    .param(b.id()).query(Sale.class).list());
            result.put("samples", sql.rows("""
                    SELECT d.name, d.phone, d.address, SUM(s.quantity) AS quantity FROM sample_distributions s JOIN sample_requests r ON r.id = s.request_id
                    JOIN doctors d ON d.id = s.doctor_id WHERE r.batch_id = :id GROUP BY d.id, d.name, d.phone, d.address""", "id", b.id()));
            return result;
        }).toList();
    }

    /** Which batches contain a material lot, for a defect that comes from a supplier. */
    @GetMapping("/lots/{id}/batches")
    public List<Batch> batchesWithLot(@PathVariable long id) {
        return db.sql(BATCHES + "WHERE b.id IN (SELECT production_id FROM production_materials WHERE lot_id = ?) ORDER BY b.id").param(id).query(Batch.class).list();
    }

    /** Quality only (see SecurityConfig). With a reason the batch cannot be sold any more; an empty reason lifts the block. */
    @PostMapping("/recall/{stockBatchId}")
    @Transactional
    public Map<String, String> block(@PathVariable long stockBatchId, @RequestBody Block request) {
        stock.block(stockBatchId, text(request.reason()));
        return Map.of("message", "Saved");
    }

    // ---- helpers ----

    private void issue(long productionId, List<Issue> materials, Authentication auth) {
        if (materials == null || materials.isEmpty()) throw new IllegalArgumentException("Choose the materials");
        Map<Long, BigDecimal> wanted = new TreeMap<>(); // sorted: two batches that use the same lots must lock them in the same order
        for (Issue issue : materials) {
            if (issue.lotId() == null) throw new IllegalArgumentException("Choose a lot for every material");
            wanted.merge(issue.lotId(), quantity(issue.quantity(), false), BigDecimal::add);
        }
        wanted.forEach((lotId, quantity) -> {
            Lot lot = lockLot(lotId);
            String label = lot.materialName() + " lot " + lot.lotNumber();
            if (!"APPROVED".equals(lot.status())) throw new IllegalStateException(label + " is not approved by quality");
            if (lot.expiryDate() != null && lot.expiryDate().isBefore(LocalDate.now())) throw new IllegalStateException(label + " has expired");
            if (lot.quantity().compareTo(quantity) < 0) throw new IllegalStateException("Only " + lot.quantity().stripTrailingZeros().toPlainString() + " " + lot.unit() + " left of " + label);
            db.sql("UPDATE material_lots SET quantity = quantity - ? WHERE id = ?").params(quantity, lotId).update();
            db.sql("INSERT INTO production_materials (production_id, lot_id, quantity, issued_by, issued_at) VALUES (?, ?, ?, ?, ?)")
                    .params(productionId, lotId, quantity, auth.getName(), LocalDateTime.now()).update();
        });
    }

    private void checkDecision(Decision d, Authentication auth, String... workDoneBy) {
        if (d.approved() == null) throw new IllegalArgumentException("Choose approve or reject");
        if (d.approved() && text(d.reference()) == null) throw new IllegalArgumentException("Enter the number of the test report");
        if (!d.approved() && text(d.note()) == null) throw new IllegalArgumentException("Enter the reason for the rejection");
        if (Arrays.asList(workDoneBy).contains(auth.getName())) {
            throw new IllegalStateException("You recorded this work yourself. A second person must check it.");
        }
    }

    private Lot lockLot(long id) {
        db.sql("SELECT id FROM material_lots WHERE id = ? FOR UPDATE").param(id).query(Long.class).optional().orElseThrow(() -> new NoSuchElementException("Lot not found"));
        return db.sql(LOTS + "WHERE l.id = ? FOR UPDATE OF l").param(id).query(Lot.class).single();
    }

    private Batch lockBatch(long id, String status) {
        Batch batch = db.sql(BATCHES + "WHERE b.id = ? FOR UPDATE OF b").param(id).query(Batch.class).optional().orElseThrow(() -> new NoSuchElementException("Batch not found"));
        if (!status.equals(batch.status())) throw new IllegalStateException("This step is not possible: the batch is already further on");
        return batch;
    }

    private List<Used> used(long productionId) {
        return db.sql("""
                SELECT pm.id, pm.lot_id, m.name AS material_name, m.unit, l.lot_number, l.supplier, pm.quantity, l.unit_cost, pm.issued_by, pm.issued_at
                FROM production_materials pm JOIN material_lots l ON l.id = pm.lot_id JOIN materials m ON m.id = l.material_id
                WHERE pm.production_id = ? ORDER BY pm.id""").param(productionId).query(Used.class).list();
    }

    private static BigDecimal quantity(BigDecimal value, boolean zeroAllowed) {
        if (value == null || value.signum() < 0 || value.compareTo(MAX_QUANTITY) > 0) throw new IllegalArgumentException("Quantity is not valid");
        if (value.stripTrailingZeros().scale() > 3) throw new IllegalArgumentException("Quantities can have 3 decimals at most");
        if (!zeroAllowed && value.signum() == 0) throw new IllegalArgumentException("Quantity must be more than 0");
        return value;
    }

    private String required(String value, String label) {
        String clean = text(value);
        if (clean == null) throw new IllegalArgumentException(label + " is required");
        return clean;
    }

    private String text(String value) {
        String clean = sanitizer.sanitizePlainText(value);
        return clean == null || clean.isBlank() ? null : clean;
    }
}
