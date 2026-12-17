package com.pharmacms.backend.core;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** The bell in the header. */
@RestController
@RequestMapping("/api/notifications")
public class Notifier {
    private final Sql sql;
    private final Scope scope;

    public Notifier(Sql sql, Scope scope) {
        this.sql = sql;
        this.scope = scope;
    }

    public void tell(Long userId, String message, String link) {
        if (userId == null) return;
        sql.insert("notifications", "user_id", userId, "message", message.substring(0, Math.min(message.length(), 500)), "link", link, "created_at", LocalDateTime.now());
    }

    /** The direct manager; without one, every administrator. */
    public void tellSuperior(long userId, String message, String link) {
        List<Row> boss = sql.rows("SELECT p.manager_id AS id FROM staff_profiles p JOIN users u ON u.id = p.manager_id WHERE p.user_id = :id AND u.is_active", "id", userId);
        if (boss.isEmpty()) tellRole("ROLE_ADMIN", userId, message, link);
        else tell(boss.get(0).id("id"), message, link);
    }

    public void tellRole(String role, long except, String message, String link) {
        sql.rows("SELECT id FROM users WHERE is_active AND id <> :me AND (role = :role OR CAST(:role AS text) = ANY(string_to_array(extra_roles, ',')) OR (:role = 'ROLE_ADMIN' AND role = 'ROLE_SUPER_ADMIN'))", "me", except, "role", role)
                .forEach(r -> tell(r.id("id"), message, link));
    }

    @GetMapping
    public List<Row> mine() {
        return sql.rows("SELECT id, message, link, created_at, read_at FROM notifications WHERE user_id = :id ORDER BY id DESC LIMIT 30", "id", scope.me().id());
    }

    @PostMapping("/read")
    public Map<String, String> read() {
        sql.run("UPDATE notifications SET read_at = :now WHERE user_id = :id AND read_at IS NULL", "now", LocalDateTime.now(), "id", scope.me().id());
        return Map.of("message", "Saved");
    }

    @Scheduled(cron = "0 30 3 * * *")
    void cleanUp() {
        sql.run("DELETE FROM notifications WHERE created_at < :old", "old", LocalDateTime.now().minusDays(90));
    }
}
