package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Role;
import com.pharmacms.backend.entity.User;
import com.pharmacms.backend.repository.UserRepository;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

/** Staff accounts. Everyone manages only roles below their own (see Role.canManage). */
@RestController
@RequestMapping("/api/users")
public class UserController {
    public record UserRequest(String name, String email, String password, Role role, List<Role> extraRoles, Boolean active, Boolean temporaryPassword) {}

    public record UserView(Long id, String name, String email, Role role, List<Role> extraRoles, boolean active, LocalDateTime createdAt, boolean passwordTemporary) {
        static UserView of(User u) {
            return new UserView(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.extraRoleList(), u.isActive(), u.getCreatedAt(), u.isPasswordTemporary());
        }
    }

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final HtmlSanitizerService sanitizer;

    public UserController(UserRepository userRepository, PasswordEncoder passwordEncoder, HtmlSanitizerService sanitizer) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.sanitizer = sanitizer;
    }

    public static void checkEmail(String email) {
        if (email == null || !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) throw new IllegalArgumentException("A valid email is required");
    }

    public static void checkPassword(String password) {
        if (password == null || password.length() < 10) {
            throw new IllegalArgumentException("Password must be at least 10 characters");
        }
        // bcrypt ignores everything after 72 bytes
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password is too long (72 characters at most)");
        }
    }

    @GetMapping
    public List<UserView> list() {
        return userRepository.findAll().stream().map(UserView::of).toList();
    }

    @PostMapping
    public UserView create(@RequestBody UserRequest request, Authentication auth) {
        String name = sanitizer.sanitizePlainText(request.name());
        String email = request.email() == null ? "" : request.email().trim();
        if (name == null || name.isEmpty()) throw new IllegalArgumentException("Name is required");
        checkEmail(email);
        if (userRepository.existsByEmail(email)) throw new IllegalStateException("An account with this email already exists");
        checkPassword(request.password());
        Role role = request.role() == null ? Role.ROLE_EDITOR : request.role();
        checkMayManage(auth, role);
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user.setPasswordTemporary(Boolean.TRUE.equals(request.temporaryPassword()));
        setExtraRoles(user, request.extraRoles(), auth);
        return UserView.of(userRepository.save(user));
    }

    /** Changes the role and/or sets a new password. */
    @PutMapping("/{id}")
    public UserView update(@PathVariable @NonNull Long id, @RequestBody UserRequest request, Authentication auth) {
        User user = find(id);
        checkMayManage(auth, user.getRole());
        if (request.role() != null && request.role() != user.getRole()) {
            checkMayManage(auth, request.role());
            user.setRole(request.role());
        }
        if (request.extraRoles() != null) setExtraRoles(user, request.extraRoles(), auth);
        if (request.active() != null) user.setActive(request.active());
        if (request.password() != null && !request.password().isEmpty()) {
            checkPassword(request.password());
            user.setPassword(passwordEncoder.encode(request.password()));
            user.setPasswordChangedAt(LocalDateTime.now());
            user.setPasswordTemporary(Boolean.TRUE.equals(request.temporaryPassword()));
        }
        return UserView.of(userRepository.save(user));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @NonNull Long id, Authentication auth) {
        User user = find(id);
        checkMayManage(auth, user.getRole());
        try {
            userRepository.delete(user);
            userRepository.flush();
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new IllegalStateException("This person has records, which must be kept. Switch the account off instead.");
        }
        return ResponseEntity.ok().build();
    }

    private void setExtraRoles(User user, List<Role> roles, Authentication auth) {
        if (roles == null) return;
        roles.forEach(r -> checkMayManage(auth, r));
        user.setExtraRoles(roles.stream().filter(r -> r != user.getRole()).distinct().map(Enum::name).collect(java.util.stream.Collectors.joining(",")));
    }

    /** Nobody can manage their own role, so nobody can delete or demote themselves either. */
    private void checkMayManage(Authentication auth, Role role) {
        Role own = userRepository.findByEmail(auth.getName()).orElseThrow().getRole();
        if (!own.canManage(role)) throw new IllegalStateException("Your account cannot manage this role");
    }

    private User find(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new NoSuchElementException("User not found"));
    }
}
