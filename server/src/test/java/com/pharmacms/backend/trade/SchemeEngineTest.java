package com.pharmacms.backend.trade;

import com.pharmacms.backend.trade.SchemeEngine.Scheme;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SchemeEngineTest {
    private static final BigDecimal RATE = new BigDecimal("80.00");
    private final Scheme five = new Scheme(1, 7L, 100, new BigDecimal("5"), 0, null, null);
    private final Scheme eight = new Scheme(2, 7L, 500, new BigDecimal("8"), 0, null, null);
    private final Scheme tenPlusOne = new Scheme(3, 7L, 10, null, 1, null, null);

    @Test
    void nothingBelowTheMinimumOrForAnotherProduct() {
        assertTrue(SchemeEngine.best(List.of(five), 7, 99, RATE).isEmpty());
        assertTrue(SchemeEngine.best(List.of(five), 8, 100, RATE).isEmpty());
    }

    @Test
    void theHigherSlabWinsOnceItIsReached() {
        assertEquals(1, SchemeEngine.best(List.of(five, eight), 7, 499, RATE).orElseThrow().scheme().id());
        assertEquals(2, SchemeEngine.best(List.of(five, eight), 7, 500, RATE).orElseThrow().scheme().id());
    }

    @Test
    void freeGoodsCountFullSetsOnlyAndBeatASmallerDiscount() {
        var best = SchemeEngine.best(List.of(five, tenPlusOne), 7, 109, RATE).orElseThrow();
        assertEquals(3, best.scheme().id());
        assertEquals(10, best.freeQuantity());
    }

    @Test
    void schemeWithoutProductIsForAll() {
        assertTrue(SchemeEngine.best(List.of(new Scheme(4, null, 1, BigDecimal.ONE, 0, null, null)), 99, 1, RATE).isPresent());
    }

    @Test
    void discountsAreAppliedOneAfterTheOther() {
        assertEquals(0, new BigDecimal("14.5").compareTo(SchemeEngine.combine(BigDecimal.TEN, new BigDecimal("5"))));
    }
}
