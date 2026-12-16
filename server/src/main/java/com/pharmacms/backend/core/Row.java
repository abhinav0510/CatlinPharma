package com.pharmacms.backend.core;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;

/** One result row with camelCase keys, so it can be sent to the browser as it is. */
public class Row extends LinkedHashMap<String, Object> {
    /** null for an empty column */
    public Long id(String key) { return get(key) == null ? null : ((Number) get(key)).longValue(); }
    public int num(String key) { return ((Number) get(key)).intValue(); }
    public BigDecimal dec(String key) { return get(key) == null ? null : get(key) instanceof BigDecimal d ? d : new BigDecimal(get(key).toString()); }
    public String str(String key) { return (String) get(key); }
    public boolean yes(String key) { return Boolean.TRUE.equals(get(key)); }
    public LocalDate day(String key) { return (LocalDate) get(key); }
    public LocalDateTime time(String key) { return (LocalDateTime) get(key); }
}
