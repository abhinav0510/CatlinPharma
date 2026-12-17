package com.pharmacms.backend.security;

import com.pharmacms.backend.entity.User;
import com.pharmacms.backend.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtTokenProvider jwtTokenProvider, UserRepository userRepository) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (StringUtils.hasText(header) && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            if (jwtTokenProvider.validateToken(token)) {
                // A removed account is simply not signed in; it must not turn into a server error
                User user = userRepository.findByEmail(jwtTokenProvider.getUsername(token))
                        .filter(User::isActive)
                        .filter(u -> issuedAfterPasswordChange(token, u)).orElse(null);
                if (user != null && user.isPasswordTemporary() && needsOwnPassword(request)) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setContentType("application/json");
                    response.getWriter().write("{\"error\":\"Choose your own password first (Team & password)\"}");
                    return;
                }
                if (user != null) {
                    SecurityContextHolder.getContext().setAuthentication(
                            new UsernamePasswordAuthenticationToken(user.getEmail(), null, user.authorities()));
                }
            }
        }
        filterChain.doFilter(request, response);
    }

    private static boolean needsOwnPassword(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.startsWith("/api/") && !path.startsWith("/api/auth/") && !path.equals("/api/account") && !path.startsWith("/api/account/") && !path.equals("/api/settings");
    }

    /** Changing a password signs out every session that existed before the change. */
    private boolean issuedAfterPasswordChange(String token, User user) {
        return user.getPasswordChangedAt() == null || !jwtTokenProvider.getIssuedAt(token).isBefore(
                user.getPasswordChangedAt().atZone(ZoneId.systemDefault()).toInstant().truncatedTo(ChronoUnit.SECONDS));
    }
}
