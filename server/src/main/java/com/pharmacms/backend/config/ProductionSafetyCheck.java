package com.pharmacms.backend.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Stops a production start that uses a secret published in this repository. */
@Component
@Profile("prod")
public class ProductionSafetyCheck {
    private static final String PUBLISHED_JWT_SECRET = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";

    @Value("${jwt.secret}")
    private String jwtSecret;


    @PostConstruct
    void verify() {
        if (PUBLISHED_JWT_SECRET.equals(jwtSecret.trim())) {
            throw new IllegalStateException("JWT_SECRET is the public example value. Generate one with: openssl rand -base64 48");
        }
    }
}
