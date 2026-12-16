package com.pharmacms.backend.trade;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.Comparator;
import java.util.Optional;

/** Picks the scheme that is worth most to the customer. One scheme per order line; schemes are never added together. */
final class SchemeEngine {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private SchemeEngine() {}

    /** percent is set for a discount, otherwise freeQuantity; freeRate = price of one free pack, to compare schemes */
    record Scheme(long id, Long productId, int minQuantity, BigDecimal percent, int freeQuantity, Long freeProductId, BigDecimal freeRate) {}
    record Benefit(Scheme scheme, BigDecimal percent, int freeQuantity, BigDecimal value) {}

    static Optional<Benefit> best(Collection<Scheme> schemes, long productId, int quantity, BigDecimal rate) {
        return schemes.stream().filter(s -> (s.productId() == null || s.productId() == productId) && quantity >= s.minQuantity())
                .map(s -> benefit(s, quantity, rate)).max(Comparator.comparing(Benefit::value).thenComparing(b -> -b.scheme().id()));
    }

    private static Benefit benefit(Scheme s, int quantity, BigDecimal rate) {
        if (s.percent() != null) return new Benefit(s, s.percent(), 0, rate.multiply(BigDecimal.valueOf(quantity)).multiply(s.percent()).divide(HUNDRED, 2, RoundingMode.HALF_UP));
        int free = Math.multiplyExact(quantity / s.minQuantity(), s.freeQuantity());
        BigDecimal worth = s.freeProductId() == null ? rate : s.freeRate() == null ? BigDecimal.ZERO : s.freeRate();
        return new Benefit(s, BigDecimal.ZERO, free, worth.multiply(BigDecimal.valueOf(free)));
    }

    /** 10% and then 5% is 14.5%, not 15% */
    static BigDecimal combine(BigDecimal a, BigDecimal b) {
        return HUNDRED.subtract(HUNDRED.subtract(a).multiply(HUNDRED.subtract(b)).divide(HUNDRED, 2, RoundingMode.HALF_UP));
    }
}
