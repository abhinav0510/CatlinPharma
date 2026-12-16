package com.pharmacms.backend.billing;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** GST of one invoice line. Every amount is rounded to the paisa, and the parts always add up to the line amount. */
final class TaxCalculator {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    record Tax(BigDecimal taxable, BigDecimal cgst, BigDecimal sgst, BigDecimal igst) {
        static final Tax ZERO = new Tax(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);

        Tax plus(Tax o) {
            return new Tax(taxable.add(o.taxable), cgst.add(o.cgst), sgst.add(o.sgst), igst.add(o.igst));
        }

        BigDecimal total() { return taxable.add(cgst).add(sgst).add(igst); }
    }

    private TaxCalculator() {}

    /**
     * @param rate         price of one unit
     * @param gstRate      0 when the seller may not charge GST
     * @param taxInclusive whether rate already contains the GST (retail, MRP) or not (trade)
     * @param interState   IGST instead of CGST + SGST
     */
    static Tax line(BigDecimal rate, int quantity, BigDecimal discountPercent, BigDecimal gstRate, boolean taxInclusive, boolean interState) {
        BigDecimal amount = money(rate.multiply(BigDecimal.valueOf(quantity))
                .multiply(HUNDRED.subtract(discountPercent)).divide(HUNDRED, 6, RoundingMode.HALF_UP));
        BigDecimal base = taxInclusive ? HUNDRED.add(gstRate) : HUNDRED;
        BigDecimal exactTax = amount.multiply(gstRate).divide(base, 6, RoundingMode.HALF_UP);

        BigDecimal none = money(BigDecimal.ZERO);
        BigDecimal igst = interState ? money(exactTax) : none;
        BigDecimal half = interState ? none : money(exactTax.divide(BigDecimal.valueOf(2), 6, RoundingMode.HALF_UP));
        return new Tax(taxInclusive ? amount.subtract(igst).subtract(half).subtract(half) : amount, half, half, igst);
    }

    /** Share of an amount for the units returned now, so that returning everything in steps gives back exactly the whole amount. */
    static BigDecimal returnedShare(BigDecimal amount, int quantity, int alreadyReturned, int returnedNow) {
        return share(amount, quantity, alreadyReturned + returnedNow).subtract(share(amount, quantity, alreadyReturned));
    }

    private static BigDecimal share(BigDecimal amount, int quantity, int part) {
        return amount.multiply(BigDecimal.valueOf(part)).divide(BigDecimal.valueOf(quantity), 2, RoundingMode.HALF_UP);
    }

    static BigDecimal money(BigDecimal value) { return value.setScale(2, RoundingMode.HALF_UP); }
}
