package com.pharmacms.backend.field;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Signs that a visit may not have happened as reported. They are shown to the manager and never block a visit:
 * GPS is often poor inside buildings.
 */
final class VisitChecks {
    private VisitChecks() {}

    record Point(BigDecimal lat, BigDecimal lng) {
        static Point of(Number lat, Number lng) { return lat == null || lng == null ? null : new Point(new BigDecimal(lat.toString()), new BigDecimal(lng.toString())); }
    }

    /** Great-circle distance in metres */
    static int metres(Point a, Point b) {
        double lat1 = Math.toRadians(a.lat().doubleValue()), lat2 = Math.toRadians(b.lat().doubleValue());
        double dLat = lat2 - lat1, dLng = Math.toRadians(b.lng().doubleValue() - a.lng().doubleValue());
        double h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin(dLng / 2), 2);
        return (int) Math.round(2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h))));
    }

    /** previous* = the end of the visit before this one, or null */
    static List<String> flags(Point in, Integer accuracy, Integer distanceToKnownPlace, int radius, LocalDateTime checkIn, LocalDateTime checkOut, LocalDateTime received,
                              Point previous, LocalDateTime previousEnd, boolean overlaps) {
        List<String> flags = new ArrayList<>();
        if (in == null) flags.add("NO_LOCATION");
        else if (accuracy != null && accuracy > 200) flags.add("INACCURATE_LOCATION");
        if (distanceToKnownPlace != null && distanceToKnownPlace > radius + Math.min(accuracy == null ? 0 : accuracy, 500)) flags.add("FAR_AWAY");
        if (checkOut != null && Duration.between(checkIn, checkOut).toMinutes() < 2) flags.add("VERY_SHORT");
        if (Duration.between(checkIn, received).toMinutes() > 30) flags.add("SENT_LATER");
        if (overlaps) flags.add("OVERLAPS");
        if (in != null && previous != null && previousEnd != null && !overlaps) {
            double hours = Math.max(Duration.between(previousEnd, checkIn).toSeconds(), 60) / 3600.0;
            int metres = metres(previous, in);
            if (metres > 2000 && metres / 1000.0 / hours > 120) flags.add("IMPOSSIBLE_TRAVEL");
        }
        return flags;
    }
}
