package com.pharmacms.backend.activity;

import com.pharmacms.backend.security.RateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.time.LocalDateTime;

/** Records who changed what: every successful sign-in and every successful change made by staff. */
@Component
public class ActivityInterceptor implements HandlerInterceptor {
    private static final Logger logger = LoggerFactory.getLogger(ActivityInterceptor.class);
    private final JdbcClient db;

    public ActivityInterceptor(JdbcClient db) {
        this.db = db;
    }

    @Override
    public void afterCompletion(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                @NonNull Object handler, Exception ex) {
        Authentication user = SecurityContextHolder.getContext().getAuthentication();
        if (request.getMethod().equals("GET") || response.getStatus() >= 400
                || user == null || user instanceof AnonymousAuthenticationToken) return;
        String path = request.getRequestURI();
        try {
            db.sql("INSERT INTO activity_log (created_at, user_email, method, path, ip) VALUES (?, ?, ?, ?, ?)")
                    .params(LocalDateTime.now(), user.getName(), request.getMethod(),
                            path.substring(0, Math.min(path.length(), 500)), RateLimiter.clientIp(request))
                    .update();
        } catch (RuntimeException e) {
            logger.error("Could not write the activity log", e); // the change itself already succeeded
        }
    }
}
