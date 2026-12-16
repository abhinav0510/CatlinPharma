package com.pharmacms.backend.core;

import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

/** Administrators only (see SecurityConfig). */
@RestController
@RequestMapping("/api/webhooks")
public class WebhookController {
    public record Hook(String url, List<String> events) {}

    private final Sql sql;
    private final WebhookService service;

    public WebhookController(Sql sql, WebhookService service) {
        this.sql = sql;
        this.service = service;
    }

    @GetMapping
    public Map<String, Object> list() {
        return Map.of("events", WebhookService.EVENTS.stream().sorted().toList(),
                "hooks", sql.rows("SELECT id, url, events FROM webhooks ORDER BY id"),
                "deliveries", sql.rows("SELECT id, webhook_id, event, status, attempts, last_error, created_at FROM webhook_deliveries ORDER BY id DESC LIMIT 20"));
    }

    /** The secret is shown once; the receiver uses it to check the signature. */
    @PostMapping
    public Map<String, Object> create(@RequestBody Hook hook) {
        String url = sql.need(hook.url(), "Address");
        service.check(url);
        if (hook.events() == null || hook.events().isEmpty() || !WebhookService.EVENTS.containsAll(hook.events())) throw new IllegalArgumentException("Choose at least one event");
        byte[] random = new byte[24];
        new SecureRandom().nextBytes(random);
        String secret = HexFormat.of().formatHex(random);
        return Map.of("id", sql.insert("webhooks", "url", url, "secret", secret, "events", String.join(",", hook.events())), "secret", secret);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> delete(@PathVariable long id) {
        sql.run("DELETE FROM webhooks WHERE id = :id", "id", id);
        return Map.of("message", "Deleted");
    }
}
