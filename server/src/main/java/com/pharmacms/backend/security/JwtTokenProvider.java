package com.pharmacms.backend.security;

import io.jsonwebtoken.*;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.util.Date;

@Component
public class JwtTokenProvider {

    private final SecretKey key;
    private final long jwtExpirationDate;

    public JwtTokenProvider(@Value("${jwt.secret}") String secret, @Value("${jwt.expiration}") long expiration) {
        this.key = keyFrom(secret.trim());
        this.jwtExpirationDate = expiration;
    }

    /** Any text of 32 characters or more. Checked at the start: otherwise the first sign-in would fail, with a right password. */
    static SecretKey keyFrom(String secret) {
        if (secret.length() < 32) {
            throw new IllegalStateException("JWT_SECRET is too short: it needs 32 characters or more. Make one with: openssl rand -hex 48");
        }
        try {
            byte[] decoded = Decoders.BASE64.decode(secret); // as always, so that existing sign-ins stay valid
            if (decoded.length >= 32) return Keys.hmacShaKeyFor(decoded);
        } catch (io.jsonwebtoken.io.DecodingException e) {
            // not base64: plain text
        }
        try {
            return Keys.hmacShaKeyFor(java.security.MessageDigest.getInstance("SHA-512").digest(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public String generateToken(Authentication authentication) {
        return generateToken(authentication.getName());
    }

    public String generateToken(String username) {
        Date currentDate = new Date();
        Date expireDate = new Date(currentDate.getTime() + jwtExpirationDate);

        return Jwts.builder()
                .subject(username)
                .issuedAt(new Date())
                .expiration(expireDate)
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public String getUsername(String token) {
        return claims(token).getSubject();
    }

    public java.time.Instant getIssuedAt(String token) {
        return claims(token).getIssuedAt().toInstant();
    }

    private Claims claims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
