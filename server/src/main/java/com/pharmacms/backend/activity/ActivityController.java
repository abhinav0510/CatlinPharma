package com.pharmacms.backend.activity;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

/** Super admin only (see SecurityConfig). */
@RestController
public class ActivityController {
    public record Entry(Long id, LocalDateTime createdAt, String userEmail, String method, String path, String ip) {}

    private final JdbcClient db;

    public ActivityController(JdbcClient db) {
        this.db = db;
    }

    /** 200 entries, newest first; pass the last id to get the next page. */
    @GetMapping("/api/activity")
    public List<Entry> list(@RequestParam(defaultValue = "9223372036854775807") long before) {
        return db.sql("SELECT * FROM activity_log WHERE id < ? ORDER BY id DESC LIMIT 200").param(before).query(Entry.class).list();
    }
}
