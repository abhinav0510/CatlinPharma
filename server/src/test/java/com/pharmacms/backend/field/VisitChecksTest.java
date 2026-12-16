package com.pharmacms.backend.field;

import com.pharmacms.backend.field.VisitChecks.Point;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class VisitChecksTest {
    private static final LocalDateTime TEN = LocalDateTime.of(2026, 12, 17, 10, 0);
    private static final Point DELHI = Point.of(28.6139, 77.2090), AGRA = Point.of(27.1767, 78.0081);

    private static List<String> flags(Point in, Integer accuracy, Integer distance, int minutes, int sentAfter, Point previous, LocalDateTime previousEnd, boolean overlaps) {
        return VisitChecks.flags(in, accuracy, distance, 500, TEN, TEN.plusMinutes(minutes), TEN.plusMinutes(sentAfter), previous, previousEnd, overlaps);
    }

    @Test
    void distanceIsRight() {
        assertEquals(178_000, VisitChecks.metres(DELHI, AGRA), 2_000);
        assertEquals(0, VisitChecks.metres(DELHI, DELHI));
    }

    @Test
    void anOrdinaryVisitHasNoFlags() {
        assertEquals(List.of(), flags(DELHI, 30, 120, 15, 0, DELHI, TEN.minusMinutes(20), false));
    }

    @Test
    void suspiciousVisitsAreMarked() {
        assertEquals(List.of("NO_LOCATION", "VERY_SHORT", "SENT_LATER", "OVERLAPS"), flags(null, null, null, 1, 90, null, null, true));
        assertEquals(List.of("FAR_AWAY"), flags(DELHI, 30, 900, 15, 0, null, null, false));
        assertEquals(List.of("IMPOSSIBLE_TRAVEL"), flags(AGRA, 30, null, 15, 0, DELHI, TEN.minusMinutes(20), false));
    }

    @Test
    void poorGpsIsNotCalledFarAway() {
        assertEquals(List.of("INACCURATE_LOCATION"), flags(DELHI, 450, 900, 15, 0, null, null, false));
    }
}
