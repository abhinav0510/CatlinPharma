package com.pharmacms.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "citext", nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.ROLE_EDITOR;

    private LocalDateTime createdAt = LocalDateTime.now();

    public User() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    /** More roles for this account, separated by commas: a small company gives several jobs to one person. */
    private String extraRoles;

    /** An inactive account cannot sign in; its records stay. */
    private Boolean isActive = true;

    public String getExtraRoles() { return extraRoles; }
    public void setExtraRoles(String extraRoles) { this.extraRoles = extraRoles; }

    public boolean isActive() { return !Boolean.FALSE.equals(isActive); }
    public void setActive(boolean active) { this.isActive = active; }

    public java.util.List<Role> extraRoleList() {
        return extraRoles == null || extraRoles.isBlank() ? java.util.List.of()
                : java.util.Arrays.stream(extraRoles.split(",")).map(Role::valueOf).toList();
    }

    /** What this account may do: its role together with the additional ones. */
    public java.util.Set<org.springframework.security.core.GrantedAuthority> authorities() {
        java.util.Set<org.springframework.security.core.GrantedAuthority> all = new java.util.LinkedHashSet<>(role.authorities());
        extraRoleList().forEach(r -> all.addAll(r.authorities()));
        return all;
    }

    /** Chosen by an administrator; the person must replace it before anything else works. */
    private boolean passwordTemporary;

    public boolean isPasswordTemporary() { return passwordTemporary; }
    public void setPasswordTemporary(boolean passwordTemporary) { this.passwordTemporary = passwordTemporary; }

    private LocalDateTime passwordChangedAt;

    public LocalDateTime getPasswordChangedAt() { return passwordChangedAt; }
    public void setPasswordChangedAt(LocalDateTime passwordChangedAt) { this.passwordChangedAt = passwordChangedAt; }
}
