package com.pharmacms.backend.core;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Each customer buys the modules they need. A module that is off answers 403, whatever the role. */
@Component
public class Modules implements HandlerInterceptor {
    /** Settings that switch a module; only a super admin may change them. */
    public static final Set<String> KEYS = Set.of("billing_enabled", "module_crm", "module_field", "module_promotion", "module_distribution", "module_analytics");
    private static final Map<String, String> PATHS = new LinkedHashMap<>();
    static {
        PATHS.put("/api/doctors", "module_crm");
        PATHS.put("/api/crm", "module_crm");
        PATHS.put("/api/field", "module_field");
        PATHS.put("/api/claims", "module_field");
        PATHS.put("/api/promo", "module_promotion");
        PATHS.put("/api/samples", "module_promotion");
        PATHS.put("/api/orders", "module_distribution");
        PATHS.put("/api/schemes", "module_distribution");
        PATHS.put("/api/distributors", "module_distribution");
        PATHS.put("/api/analytics", "module_analytics");
        PATHS.put("/api/invoices", "billing_enabled");
        PATHS.put("/api/stock", "billing_enabled");
        PATHS.put("/api/reports", "billing_enabled");
    }

    private final Sql sql;

    public Modules(Sql sql) {
        this.sql = sql;
    }

    public boolean on(String key) { return !"false".equals(sql.setting(key, "true")); }

    @Override
    public boolean preHandle(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response, @NonNull Object handler) throws IOException {
        String path = request.getRequestURI();
        for (var e : PATHS.entrySet()) {
            if ((path.equals(e.getKey()) || path.startsWith(e.getKey() + "/")) && !on(e.getValue())) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"This module is switched off for your company\"}");
                return false;
            }
        }
        return true;
    }
}
