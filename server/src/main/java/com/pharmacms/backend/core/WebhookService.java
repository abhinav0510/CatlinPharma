package com.pharmacms.backend.core;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;

/**
 * Tells other software (accounting, ERP, a WhatsApp provider) what happened. The message is stored in the same
 * transaction as the event and sent afterwards, so nothing is sent for an event that was rolled back.
 */
@Service
public class WebhookService {
    public static final Set<String> EVENTS = Set.of("invoice.created", "invoice.cancelled", "payment.received", "order.approved", "customer.approved");
    private static final int MAX_ATTEMPTS = 8;

    private final Sql sql;
    private final ObjectMapper json;
    private final boolean allowPrivate;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build();

    public WebhookService(Sql sql, ObjectMapper json, @Value("${app.webhooks.allow-private:false}") boolean allowPrivate) {
        this.sql = sql;
        this.json = json;
        this.allowPrivate = allowPrivate;
    }

    public void send(String event, Map<String, ?> data) {
        for (Row hook : sql.rows("SELECT id FROM webhooks WHERE FIND_IN_SET(:event, events)", "event", event)) {
            try {
                String payload = json.writeValueAsString(Map.of("event", event, "at", LocalDateTime.now(), "data", data));
                sql.insert("webhook_deliveries", "webhook_id", hook.id("id"), "event", event, "payload", payload, "next_at", LocalDateTime.now(), "created_at", LocalDateTime.now());
            } catch (JsonProcessingException e) {
                throw new IllegalArgumentException("Could not write the event", e);
            }
        }
    }

    /** Only public https addresses, so the server cannot be used to reach machines in its own network. */
    URI check(String url) {
        try {
            URI uri = URI.create(url);
            if (uri.getHost() == null || uri.getUserInfo() != null || (!allowPrivate && !"https".equals(uri.getScheme()))) throw new IllegalArgumentException("The address must start with https://");
            for (InetAddress a : InetAddress.getAllByName(uri.getHost())) {
                boolean uniqueLocal = a.getAddress().length == 16 && (a.getAddress()[0] & 0xFE) == 0xFC;
                if (!allowPrivate && (a.isLoopbackAddress() || a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isAnyLocalAddress() || a.isMulticastAddress() || uniqueLocal)) {
                    throw new IllegalArgumentException("This address is not on the public internet");
                }
            }
            return uri;
        } catch (java.net.UnknownHostException e) {
            throw new IllegalArgumentException("This address does not exist");
        }
    }

    @Scheduled(fixedDelay = 10_000, initialDelay = 10_000)
    void deliver() {
        for (Row d : sql.rows("SELECT d.*, w.url, w.secret FROM webhook_deliveries d JOIN webhooks w ON w.id = d.webhook_id WHERE d.status = 'WAITING' AND d.next_at <= :now ORDER BY d.id LIMIT 20", "now", LocalDateTime.now())) {
            String error = attempt(d);
            int attempts = d.num("attempts") + 1;
            sql.update("webhook_deliveries", d.id("id"), "attempts", attempts, "last_error", error == null ? null : error.substring(0, Math.min(500, error.length())),
                    "status", error == null ? "SENT" : attempts >= MAX_ATTEMPTS ? "FAILED" : "WAITING", "next_at", LocalDateTime.now().plusMinutes(1L << attempts));
        }
        sql.run("DELETE FROM webhook_deliveries WHERE status <> 'WAITING' AND created_at < :old", "old", LocalDateTime.now().minusDays(30));
    }

    private String attempt(Row d) {
        try {
            HttpRequest request = HttpRequest.newBuilder(check(d.str("url"))).timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json").header("X-Event", d.str("event")).header("X-Delivery", d.get("id").toString())
                    .header("X-Signature", "sha256=" + sign(d.str("secret"), d.str("payload")))
                    .POST(HttpRequest.BodyPublishers.ofString(d.str("payload"))).build();
            int status = http.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
            return status / 100 == 2 ? null : "Answered with status " + status;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return "Interrupted";
        } catch (Exception e) {
            return e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
        }
    }

    static String sign(String secret, String payload) throws java.security.GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }
}
