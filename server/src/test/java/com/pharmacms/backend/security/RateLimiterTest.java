package com.pharmacms.backend.security;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.*;

class RateLimiterTest {
    @Test
    void blocksAfterLimitAndRecovers() throws Exception {
        RateLimiter limiter = new RateLimiter();
        Duration period = Duration.ofMillis(200);
        assertTrue(limiter.tryAcquire("a", 2, period));
        assertTrue(limiter.tryAcquire("a", 2, period));
        assertFalse(limiter.tryAcquire("a", 2, period));
        assertTrue(limiter.tryAcquire("b", 2, period));
        Thread.sleep(250);
        assertTrue(limiter.tryAcquire("a", 2, period));
    }
}
