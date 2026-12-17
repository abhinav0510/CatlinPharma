package com.pharmacms.backend.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {
    @ParameterizedTest
    @ValueSource(strings = {
            "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970", // hexadecimal
            "my-long_secret with spaces & signs! 2026", // not base64
            "abcdefghijklmnopqrstuvwxyzabcdefgh", // base64 of fewer than 32 bytes
    })
    void everyLongTextWorks(String secret) {
        JwtTokenProvider tokens = new JwtTokenProvider(secret, 60_000);
        String token = tokens.generateToken("a@b.test");
        assertTrue(tokens.validateToken(token));
        assertEquals("a@b.test", tokens.getUsername(token));
        assertFalse(new JwtTokenProvider("another" + secret, 60_000).validateToken(token));
    }

    @Test
    void shortTextStopsTheStart() {
        assertThrows(IllegalStateException.class, () -> new JwtTokenProvider("secret", 60_000));
    }
}
