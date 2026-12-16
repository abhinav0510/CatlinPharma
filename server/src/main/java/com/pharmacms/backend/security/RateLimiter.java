package com.pharmacms.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Fixed-window counter held in memory. Enough for the single-instance deployment this project uses;
 * running several server instances would need a shared store.
 */
@Component
public class RateLimiter {
    private record Window(long endsAt, int count) {}

    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    /** Counts one event and says whether the caller is still within the limit. */
    public boolean tryAcquire(String key, int max, Duration period) {
        long now = System.currentTimeMillis();
        if (windows.size() > 10_000) {
            windows.values().removeIf(w -> w.endsAt() <= now);
        }
        return windows.compute(key, (k, w) -> w == null || w.endsAt() <= now
                ? new Window(now + period.toMillis(), 1)
                : new Window(w.endsAt(), w.count() + 1)).count() <= max;
    }

    public boolean isBlocked(String key, int max) {
        Window w = windows.get(key);
        return w != null && w.endsAt() > System.currentTimeMillis() && w.count() >= max;
    }

    public void reset(String key) { windows.remove(key); }

    /** Nginx overwrites X-Real-IP, and neither the client nor the server port is public, so it can be trusted. */
    public static String clientIp(HttpServletRequest request) {
        String realIp = request.getHeader("X-Real-IP");
        return realIp != null && !realIp.isBlank() ? realIp.trim() : request.getRemoteAddr();
    }
}
