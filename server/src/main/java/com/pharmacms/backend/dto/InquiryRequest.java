package com.pharmacms.backend.dto;

/** What a visitor may send. Deliberately has no id, status or notes. */
public record InquiryRequest(String type, String name, String email, String phone, String subject,
                             String additionalInfo, String message, Boolean consent) {}
