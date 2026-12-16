package com.pharmacms.backend.entity;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

/** Staff roles, strongest first. */
public enum Role {
    /** Everything. Only created from the server's terminal (scripts/create-super-admin). */
    ROLE_SUPER_ADMIN,
    /** The business: settings, inquiries, reports, and all accounts below. */
    ROLE_ADMIN,
    /** Leads a sales team: sees and approves the work of everyone below. */
    ROLE_MANAGER,
    /** Medical representative: own doctors, customers, visits, orders and claims. */
    ROLE_MR,
    /** Approves or rejects materials and batches, blocks batches for a recall. */
    ROLE_QUALITY,
    /** Receives materials and records production. */
    ROLE_PRODUCTION,
    /** The counter: stock, customers and invoices. */
    ROLE_BILLING,
    /** Website content. */
    ROLE_EDITOR;

    /** A super admin also passes every check written for an admin. */
    public List<GrantedAuthority> authorities() {
        GrantedAuthority own = new SimpleGrantedAuthority(name());
        return this == ROLE_SUPER_ADMIN ? List.of(own, new SimpleGrantedAuthority(ROLE_ADMIN.name())) : List.of(own);
    }

    /** Accounts are managed strictly downwards, so nobody can lock out or promote themselves past their superior. */
    public boolean canManage(Role other) {
        return switch (this) {
            case ROLE_SUPER_ADMIN -> other != ROLE_SUPER_ADMIN;
            case ROLE_ADMIN -> other != ROLE_SUPER_ADMIN && other != ROLE_ADMIN;
            default -> false;
        };
    }
}
