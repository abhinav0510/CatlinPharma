package com.pharmacms.backend.core;

import com.pharmacms.backend.entity.Setting;
import com.pharmacms.backend.repository.SettingRepository;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.postgresql.util.PGobject;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.JdbcUtils;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Short forms for the CRM queries. Table and column names always come from constants in the code;
 * values always travel as parameters.
 */
@Component
public class Sql {
    private static final RowMapper<Row> ROWS = (rs, n) -> {
        Row row = new Row();
        var meta = rs.getMetaData();
        for (int i = 1; i <= meta.getColumnCount(); i++) {
            Object value = rs.getObject(i);
            if (value instanceof java.sql.Date d) value = d.toLocalDate();
            else if (value instanceof java.sql.Timestamp t) value = t.toLocalDateTime();
            else if (value instanceof PGobject o) value = o.getValue(); // citext
            row.put(JdbcUtils.convertUnderscoreNameToPropertyName(JdbcUtils.lookupColumnName(meta, i)), value);
        }
        return row;
    };

    /** Link tables without a number of their own */
    private static final Set<String> WITHOUT_ID = Set.of("doctor_links", "visit_products");

    private final JdbcClient db;
    private final SettingRepository settings;
    private final HtmlSanitizerService sanitizer;

    public Sql(JdbcClient db, SettingRepository settings, HtmlSanitizerService sanitizer) {
        this.db = db;
        this.settings = settings;
        this.sanitizer = sanitizer;
    }

    /** p = name, value, name, value ... Maps may stand in for a pair. */
    private JdbcClient.StatementSpec spec(String sql, Object... p) {
        JdbcClient.StatementSpec spec = db.sql(sql);
        for (int i = 0; i < p.length; i++) {
            if (p[i] instanceof Map<?, ?> map) {
                for (var e : map.entrySet()) spec = spec.param((String) e.getKey(), e.getValue());
            } else {
                spec = spec.param((String) p[i], p[++i]);
            }
        }
        return spec;
    }

    public List<Row> rows(String sql, Object... p) { return spec(sql, p).query(ROWS).list(); }

    public Optional<Row> find(String sql, Object... p) { return spec(sql, p).query(ROWS).optional(); }

    public Row row(String what, String sql, Object... p) {
        return find(sql, p).orElseThrow(() -> new NoSuchElementException(what + " not found"));
    }

    public <T> T value(Class<T> type, String sql, Object... p) { return spec(sql, p).query(type).single(); }

    public boolean exists(String sql, Object... p) { return value(Long.class, "SELECT COUNT(*) FROM (" + sql + ") x", p) > 0; }

    public int run(String sql, Object... p) { return spec(sql, p).update(); }

    /** kv = column, value, column, value ... */
    public long insert(String table, Object... kv) {
        Map<String, Object> values = pairs(kv);
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        var insert = db.sql("INSERT INTO " + table + " (" + String.join(", ", values.keySet()) + ") VALUES ("
                + values.keySet().stream().map(k -> ":" + k).collect(Collectors.joining(", ")) + ")").params(values);
        if (WITHOUT_ID.contains(table)) {
            insert.update();
            return 0;
        }
        insert.update(key, "id");
        return Objects.requireNonNull(key.getKey()).longValue();
    }

    public void update(String table, long id, Object... kv) {
        Map<String, Object> values = pairs(kv);
        String set = values.keySet().stream().map(k -> k + " = :" + k).collect(Collectors.joining(", "));
        db.sql("UPDATE " + table + " SET " + set + " WHERE id = :row_id").params(values).param("row_id", id).update();
    }

    private static Map<String, Object> pairs(Object... kv) {
        Map<String, Object> values = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) values.put((String) kv[i], kv[i + 1]);
        return values;
    }

    /** Plain text without markup; null when empty */
    public String text(String value) {
        String clean = sanitizer.sanitizePlainText(value);
        return clean == null || clean.isBlank() ? null : clean;
    }

    public String need(String value, String label) {
        String clean = text(value);
        if (clean == null) throw new IllegalArgumentException(label + " is required");
        return clean;
    }

    public static <T> T need(T value, String label) {
        if (value == null) throw new IllegalArgumentException(label + " is required");
        return value;
    }

    public static String oneOf(String value, Collection<String> allowed, String label) {
        if (value == null || !allowed.contains(value)) throw new IllegalArgumentException("Choose a valid " + label);
        return value;
    }

    public String setting(String key, String fallback) {
        return settings.findById(key).map(Setting::getValue).filter(v -> !v.isBlank()).orElse(fallback);
    }

    /** Text for LIKE that finds q anywhere; "%%" when q is empty */
    public static String like(String q) {
        return "%" + q.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }
}
