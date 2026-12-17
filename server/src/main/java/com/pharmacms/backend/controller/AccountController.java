package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.User;
import com.pharmacms.backend.repository.UserRepository;
import com.pharmacms.backend.security.JwtTokenProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

/** The signed-in staff member's own account. */
@RestController
@RequestMapping("/api/account")
public class AccountController {
    public record PasswordChange(String currentPassword, String newPassword) {}

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokens;

    public AccountController(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtTokenProvider tokens) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
    }

    @GetMapping
    public UserController.UserView me(Authentication auth) {
        return UserController.UserView.of(current(auth));
    }

    @PutMapping("/password")
    public Map<String, String> changePassword(@RequestBody PasswordChange change, Authentication auth) {
        User user = current(auth);
        if (change.currentPassword() == null || !passwordEncoder.matches(change.currentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        UserController.checkPassword(change.newPassword());
        if (change.newPassword().equals(change.currentPassword())) throw new IllegalArgumentException("Choose a password that is different from the current one");
        user.setPasswordTemporary(false);
        user.setPassword(passwordEncoder.encode(change.newPassword()));
        user.setPasswordChangedAt(LocalDateTime.now());
        userRepository.save(user);
        // Older sessions stop working; this one continues with a fresh token
        return Map.of("accessToken", tokens.generateToken(user.getEmail()));
    }

    private User current(Authentication auth) {
        return userRepository.findByEmail(auth.getName()).orElseThrow();
    }
}
