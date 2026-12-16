package com.pharmacms.backend.billing;

import java.math.BigDecimal;

/** Checks for money that arrives from a form. */
final class Amounts {
    private static final BigDecimal MAX = new BigDecimal("99999999.99");

    private Amounts() {}

    static BigDecimal required(BigDecimal value, String label) {
        BigDecimal amount = optional(value, label);
        if (amount.signum() == 0) throw new IllegalArgumentException(label + " must be more than 0");
        return amount;
    }

    static BigDecimal optional(BigDecimal value, String label) {
        if (value == null) return BigDecimal.ZERO;
        if (value.signum() < 0) throw new IllegalArgumentException(label + " cannot be negative");
        if (value.compareTo(MAX) > 0) throw new IllegalArgumentException(label + " is too large");
        return TaxCalculator.money(value);
    }
}
