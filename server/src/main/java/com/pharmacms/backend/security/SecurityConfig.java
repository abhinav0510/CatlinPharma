package com.pharmacms.backend.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import jakarta.servlet.http.HttpServletResponse;
import java.util.Arrays;

import org.springframework.beans.factory.annotation.Value;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${cors.allowed-origins}")
    private String allowedOriginsConfig;

    private final JwtAuthenticationEntryPoint authenticationEntryPoint;
    private final JwtAuthenticationFilter authenticationFilter;

    public SecurityConfig(JwtAuthenticationEntryPoint authenticationEntryPoint, JwtAuthenticationFilter authenticationFilter) {
        this.authenticationEntryPoint = authenticationEntryPoint;
        this.authenticationFilter = authenticationFilter;
    }

    @Bean
    public static PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http.csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .authorizeHttpRequests((authorize) ->
                        authorize.dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ERROR).permitAll()
                                .requestMatchers("/api/auth/**").permitAll()
                                .requestMatchers("/uploads/**").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/settings").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/categories", "/api/categories/**").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/products", "/api/products/**").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/jobs", "/api/jobs/**").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/blogs/admin", "/api/gallery/admin").hasAnyRole("ADMIN", "EDITOR")
                                .requestMatchers(HttpMethod.GET, "/api/blogs", "/api/blogs/slug/**", "/api/blogs/**").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/dealers").permitAll()
                                .requestMatchers(HttpMethod.GET, "/api/gallery", "/api/gallery/**").permitAll()
                                .requestMatchers(HttpMethod.POST, "/api/inquiries", "/api/inquiries/").permitAll()
                                .requestMatchers("/actuator/health").permitAll()
                                .requestMatchers("/api/activity").hasRole("SUPER_ADMIN")
                                .requestMatchers("/api/reports/**").hasRole("ADMIN")
                                .requestMatchers(HttpMethod.POST, "/api/invoices/*/cancel").hasRole("ADMIN")
                                // The controllers narrow these down to the person's own team (see Scope)
                                .requestMatchers(HttpMethod.GET, "/api/org", "/api/org/targets").hasAnyRole("ADMIN", "BILLING", "MANAGER", "MR", "QUALITY")
                                .requestMatchers(HttpMethod.POST, "/api/org/targets").hasAnyRole("ADMIN", "MANAGER")
                                .requestMatchers("/api/org/**", "/api/import/**", "/api/webhooks", "/api/webhooks/**").hasRole("ADMIN")
                                .requestMatchers(HttpMethod.GET, "/api/customers").hasAnyRole("ADMIN", "BILLING", "MANAGER", "MR")
                                .requestMatchers(HttpMethod.POST, "/api/customers").hasAnyRole("ADMIN", "BILLING", "MANAGER", "MR")
                                .requestMatchers("/api/doctors", "/api/doctors/**", "/api/field/**").hasAnyRole("ADMIN", "MANAGER", "MR")
                                .requestMatchers("/api/crm/**", "/api/claims/**", "/api/samples", "/api/samples/**", "/api/orders", "/api/orders/**", "/api/distributors", "/api/distributors/**")
                                        .hasAnyRole("ADMIN", "BILLING", "MANAGER", "MR")
                                .requestMatchers(HttpMethod.GET, "/api/schemes").hasAnyRole("ADMIN", "BILLING", "MANAGER", "MR")
                                .requestMatchers("/api/schemes", "/api/schemes/**").hasAnyRole("ADMIN", "BILLING", "MANAGER")
                                .requestMatchers("/api/promo", "/api/promo/**").hasAnyRole("ADMIN", "MANAGER", "MR", "QUALITY")
                                .requestMatchers("/api/approvals", "/api/approvals/**").hasAnyRole("ADMIN", "MANAGER", "BILLING", "QUALITY")
                                .requestMatchers("/api/analytics").hasAnyRole("ADMIN", "MANAGER", "MR")
                                .requestMatchers("/api/catalogue", "/api/notifications", "/api/notifications/**", "/api/documents/**").authenticated()
                                .requestMatchers("/api/stock/**", "/api/customers/**", "/api/invoices", "/api/invoices/**").hasAnyRole("ADMIN", "BILLING")
                                .requestMatchers(HttpMethod.POST, "/api/production/*/*/decision", "/api/production/recall/*").hasAnyRole("ADMIN", "QUALITY")
                                .requestMatchers(HttpMethod.GET, "/api/production", "/api/production/**").hasAnyRole("ADMIN", "PRODUCTION", "QUALITY")
                                .requestMatchers("/api/production/**").hasAnyRole("ADMIN", "PRODUCTION")
                                .requestMatchers("/api/dashboard/stats").hasAnyRole("ADMIN", "BILLING", "EDITOR", "PRODUCTION", "QUALITY")
                                .requestMatchers("/api/settings", "/api/settings/**", "/api/inquiries", "/api/inquiries/**",
                                        "/api/users", "/api/users/**").hasRole("ADMIN")
                                .requestMatchers("/api/account", "/api/account/**").authenticated()
                                // Editors look after content; business data and accounts stay with admins
                                .anyRequest().hasAnyRole("ADMIN", "EDITOR")
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\":\"Your account is not allowed to do this\"}");
                        })
                )
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                );

        // An uploaded SVG can contain scripts. Opened directly it must not run on this origin.
        http.headers(headers -> headers.addHeaderWriter((request, response) -> {
            String uri = request.getRequestURI();
            if (uri.startsWith("/uploads/") && uri.toLowerCase().endsWith(".svg")) {
                response.setHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
            }
        }));
        http.addFilterBefore(authenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        java.util.List<String> origins = Arrays.stream(allowedOriginsConfig.split(","))
                .map(s -> s.trim())
                .filter(s -> !s.isEmpty())
                .collect(java.util.stream.Collectors.toList());
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "X-Requested-With", "Accept"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
