package com.pharmacms.backend.billing;

import com.pharmacms.backend.billing.TaxCalculator.Tax;
import com.pharmacms.backend.entity.Role;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class TaxCalculatorTest {
    private static BigDecimal d(String value) { return new BigDecimal(value); }

    @Test
    void retailPriceContainsTheTax() {
        Tax t = TaxCalculator.line(d("105"), 2, d("0"), d("5"), true, false);
        assertEquals(new Tax(d("200.00"), d("5.00"), d("5.00"), d("0.00")), t);
    }

    @Test
    void tradePriceGetsTheTaxOnTop() {
        Tax t = TaxCalculator.line(d("80"), 10, d("10"), d("18"), false, false);
        assertEquals(new Tax(d("720.00"), d("64.80"), d("64.80"), d("0.00")), t);
    }

    @Test
    void otherStateUsesIgst() {
        Tax t = TaxCalculator.line(d("100"), 1, d("0"), d("5"), false, true);
        assertEquals(new Tax(d("100.00"), d("0.00"), d("0.00"), d("5.00")), t);
    }

    @Test
    void partsOfAnInclusivePriceAlwaysAddUp() {
        for (int paise = 1; paise < 3000; paise++) {
            BigDecimal price = BigDecimal.valueOf(paise, 2);
            for (String rate : new String[]{"0", "5", "12", "18"}) {
                assertEquals(price, TaxCalculator.line(price, 1, d("0"), d(rate), true, false).total());
                assertEquals(price, TaxCalculator.line(price, 1, d("0"), d(rate), true, true).total());
            }
        }
    }

    @Test
    void returningInStepsGivesBackTheWholeAmount() {
        BigDecimal amount = d("100.00");
        BigDecimal sum = BigDecimal.ZERO;
        for (int i = 0; i < 3; i++) sum = sum.add(TaxCalculator.returnedShare(amount, 3, i, 1));
        assertEquals(amount, sum);
    }

    @Test
    void accountsAreOnlyManagedDownwards() {
        for (Role role : Role.values()) assertFalse(role.canManage(role), role + " must not manage its own level");
        assertTrue(Role.ROLE_SUPER_ADMIN.canManage(Role.ROLE_ADMIN));
        assertFalse(Role.ROLE_ADMIN.canManage(Role.ROLE_SUPER_ADMIN));
        assertFalse(Role.ROLE_BILLING.canManage(Role.ROLE_EDITOR));
        assertFalse(Role.ROLE_EDITOR.canManage(Role.ROLE_BILLING));
        assertTrue(Role.ROLE_ADMIN.canManage(Role.ROLE_QUALITY));
        assertFalse(Role.ROLE_QUALITY.canManage(Role.ROLE_PRODUCTION));
    }
}
