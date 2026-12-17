package com.pharmacms.backend.billing;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/** Stock per batch. Quantities only change through move(), which also writes the movement history. */
@Service
public class StockService {
    static final int EXPIRY_WARNING_DAYS = 90;

    public record Batch(Long id, Long productId, String batchNumber, LocalDate expiryDate, int quantity,
                        BigDecimal mrp, BigDecimal purchasePrice, BigDecimal tradePrice, BigDecimal stockistPrice, String blockedReason, long warehouseId) {}
    /** trade = price to retailers (PTR), stockist = price to stockists (PTS); both before GST and optional */
    public record Prices(BigDecimal mrp, BigDecimal trade, BigDecimal stockist) {}

    private final JdbcClient db;

    public StockService(JdbcClient db) {
        this.db = db;
    }

    /** Must run inside a transaction: the batch stays locked until it ends, so two sales cannot take the same units. */
    Batch lock(long batchId) {
        return db.sql("SELECT * FROM stock_batches WHERE id = ? FOR UPDATE").param(batchId).query(Batch.class).optional()
                .orElseThrow(() -> new NoSuchElementException("Batch not found"));
    }

    @Transactional
    public void move(long batchId, int change, String reason, String supplier, String reference, String note, String user) {
        Batch batch = lock(batchId);
        long balance = (long) batch.quantity() + change;
        if (balance < 0) throw new IllegalStateException("Only " + batch.quantity() + " left in batch " + batch.batchNumber());
        if (balance > 100_000_000) throw new IllegalArgumentException("Quantity is too large");
        db.sql("UPDATE stock_batches SET quantity = ? WHERE id = ?").params(balance, batchId).update();
        db.sql("INSERT INTO stock_movements (batch_id, change_qty, balance, reason, supplier, reference, note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
                .params(Arrays.asList(batchId, change, balance, reason, supplier, reference, note, user, LocalDateTime.now())).update();
    }

    public static Prices prices(BigDecimal mrp, BigDecimal trade, BigDecimal stockist) {
        Prices p = new Prices(Amounts.required(mrp, "MRP"), price(trade, "Retailer price"), price(stockist, "Stockist price"));
        for (BigDecimal price : Arrays.asList(p.trade(), p.stockist())) {
            if (price != null && price.compareTo(p.mrp()) > 0) throw new IllegalArgumentException("A trade price cannot be above the MRP");
        }
        return p;
    }

    public static BigDecimal price(BigDecimal value, String label) {
        return value == null ? null : Amounts.required(value, label);
    }

    /**
     * Finds or creates the batch and updates its prices; move() then adds the units. Must run inside a transaction.
     * The same batch may arrive again, as long as its printed data is the same.
     */
    public long batchFor(long productId, String number, LocalDate expiry, Prices prices, BigDecimal cost, long warehouseId) {
        // Creating the row first makes two simultaneous receipts of one batch wait for each other
        db.sql("INSERT INTO stock_batches (product_id, batch_number, expiry_date, quantity, mrp, purchase_price, warehouse_id) VALUES (?, ?, ?, 0, ?, ?, ?) ON CONFLICT (product_id, batch_number, warehouse_id) DO UPDATE SET product_id = EXCLUDED.product_id")
                .params(productId, number, expiry, prices.mrp(), cost, warehouseId).update();
        // The same batch can lie in several warehouses; its printed data and a recall apply to all of them
        List<Batch> everywhere = db.sql("SELECT * FROM stock_batches WHERE product_id = ? AND batch_number = ? ORDER BY id FOR UPDATE").params(productId, number).query(Batch.class).list();
        for (Batch b : everywhere) {
            if (!b.expiryDate().equals(expiry) || b.mrp().compareTo(prices.mrp()) != 0) {
                throw new IllegalStateException("Batch " + number + " already exists with expiry " + b.expiryDate() + " and MRP " + b.mrp() + ". Check the pack.");
            }
        }
        Batch batch = everywhere.stream().filter(b -> b.warehouseId() == warehouseId).findFirst().orElseThrow();
        everywhere.stream().map(Batch::blockedReason).filter(java.util.Objects::nonNull).findFirst()
                .ifPresent(reason -> db.sql("UPDATE stock_batches SET blocked_reason = ? WHERE id = ?").params(reason, batch.id()).update());
        db.sql("UPDATE stock_batches SET purchase_price = ?, trade_price = ?, stockist_price = ? WHERE id = ?")
                .params(Arrays.asList(cost, prices.trade(), prices.stockist(), batch.id())).update();
        return batch.id();
    }

    /** Moves units to another warehouse. Both sides are written in one transaction, so nothing is ever missing or counted twice. */
    @Transactional
    public void transfer(long batchId, long toWarehouse, int quantity, String note, String user) {
        if (quantity <= 0) throw new IllegalArgumentException("Enter the quantity");
        Batch from = lock(batchId);
        if (from.warehouseId() == toWarehouse) throw new IllegalArgumentException("Choose another warehouse");
        long to = batchFor(from.productId(), from.batchNumber(), from.expiryDate(), new Prices(from.mrp(), from.tradePrice(), from.stockistPrice()), from.purchasePrice(), toWarehouse);
        move(batchId, -quantity, "TRANSFER_OUT", null, null, note, user);
        move(to, quantity, "TRANSFER_IN", null, null, note, user);
    }

    /** Applies to the batch in every warehouse; null lifts the block */
    @Transactional
    public void block(long batchId, String reason) {
        Batch batch = lock(batchId);
        db.sql("UPDATE stock_batches SET blocked_reason = ? WHERE product_id = ? AND batch_number = ?").params(Arrays.asList(reason, batch.productId(), batch.batchNumber())).update();
    }

    public boolean hasHistory(long productId) {
        return db.sql("SELECT (SELECT COUNT(*) FROM stock_batches WHERE product_id = ?) + (SELECT COUNT(*) FROM production_batches WHERE product_id = ?)")
                .params(productId, productId).query(Long.class).single() > 0;
    }

    /** Figures for the dashboard. */
    public Map<String, Object> summary() {
        LocalDate today = LocalDate.now();
        return Map.of(
                "lowStock", count("""
                        SELECT COUNT(*) FROM products p WHERE p.reorder_level > 0 AND p.reorder_level >=
                          (SELECT COALESCE(SUM(b.quantity), 0) FROM stock_batches b WHERE b.product_id = p.id AND b.expiry_date >= ? AND b.blocked_reason IS NULL)""", today),
                "expired", count("SELECT COUNT(*) FROM stock_batches WHERE quantity > 0 AND expiry_date < ?", today),
                "expiringSoon", count("SELECT COUNT(*) FROM stock_batches WHERE quantity > 0 AND expiry_date >= ? AND expiry_date <= ?",
                        today, today.plusDays(EXPIRY_WARNING_DAYS)),
                "salesToday", db.sql("SELECT COALESCE(SUM(total), 0) FROM invoices WHERE status = 'ISSUED' AND created_at >= ?")
                        .param(today.atStartOfDay()).query(BigDecimal.class).single(),
                "outstanding", db.sql("SELECT COALESCE(SUM(total - returned - paid), 0) FROM invoices WHERE status = 'ISSUED' AND total - returned - paid > 0")
                        .query(BigDecimal.class).single());
    }

    private long count(String sql, Object... params) {
        return db.sql(sql).params(List.of(params)).query(Long.class).single();
    }
}
