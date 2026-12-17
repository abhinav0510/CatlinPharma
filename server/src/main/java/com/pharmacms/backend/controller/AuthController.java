package com.pharmacms.backend.controller;

import com.pharmacms.backend.dto.JwtAuthResponse;
import com.pharmacms.backend.dto.LoginRequest;
import com.pharmacms.backend.security.JwtTokenProvider;
import com.pharmacms.backend.security.RateLimiter;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private static final java.time.Duration LOCKOUT = java.time.Duration.ofMinutes(15);

    private final RateLimiter rateLimiter;
    private final JwtTokenProvider jwtTokenProvider;

    private final com.pharmacms.backend.activity.ActivityInterceptor activity;

    public AuthController(AuthenticationManager authenticationManager, JwtTokenProvider jwtTokenProvider, RateLimiter rateLimiter,
                          com.pharmacms.backend.activity.ActivityInterceptor activity) {
        this.activity = activity;
        this.rateLimiter = rateLimiter;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody(required = false) LoginRequest loginRequest, jakarta.servlet.http.HttpServletRequest request) {
        if (loginRequest == null || loginRequest.getEmail() == null || loginRequest.getEmail().trim().isEmpty() ||
            loginRequest.getPassword() == null || loginRequest.getPassword().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Email and password are required"));
        }

        String ip = RateLimiter.clientIp(request);
        String accountKey = "login:" + ip + ":" + loginRequest.getEmail().trim().toLowerCase();
        String ipKey = "login:" + ip;
        if (rateLimiter.isBlocked(accountKey, 5) || rateLimiter.isBlocked(ipKey, 20)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", "Too many failed sign-in attempts. Please wait 15 minutes and try again."));
        }
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            loginRequest.getEmail().trim(),
                            loginRequest.getPassword()
                    )
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);

            rateLimiter.reset(accountKey);
            String token = jwtTokenProvider.generateToken(authentication);

            return ResponseEntity.ok(new JwtAuthResponse(token));
        } catch (AuthenticationException e) {
            rateLimiter.tryAcquire(accountKey, 5, LOCKOUT);
            rateLimiter.tryAcquire(ipKey, 20, LOCKOUT);
            activity.signInFailed(loginRequest.getEmail().trim(), ip);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid email or password"));
        }
    }
}
