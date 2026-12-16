package com.pharmacms.backend.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Lets public endpoints tell a signed-in staff member from a visitor, so drafts stay private. */
public final class StaffAccess {
    private StaffAccess() {}

    public static boolean isStaff() { return has("ROLE_ADMIN") || has("ROLE_EDITOR"); }

    public static boolean isAdmin() { return has("ROLE_ADMIN"); }

    public static boolean isSuperAdmin() { return has("ROLE_SUPER_ADMIN"); }

    /** Any signed-in account, not only those who edit the website. */
    public static boolean isSignedIn() { return isStaff() || isBilling() || has("ROLE_PRODUCTION") || has("ROLE_QUALITY") || has("ROLE_MANAGER") || has("ROLE_MR"); }

    public static boolean isBilling() { return has("ROLE_BILLING"); }

    private static boolean has(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream().anyMatch(a -> role.equals(a.getAuthority()));
    }
}
