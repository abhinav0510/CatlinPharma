package com.catlin.backend.controller;

import com.catlin.backend.entity.Inquiry;
import com.catlin.backend.repository.InquiryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import com.catlin.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final InquiryRepository inquiryRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public InquiryController(InquiryRepository inquiryRepository, HtmlSanitizerService htmlSanitizerService) {
        this.inquiryRepository = inquiryRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    // Public endpoint to submit inquiries
    @PostMapping
    public ResponseEntity<?> submitInquiry(@RequestBody Inquiry inquiry) {
        if (inquiry == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Inquiry payload is required"));
        }

        String type = sanitizeAndTrim(inquiry.getType());
        String name = sanitizeAndTrim(inquiry.getName());
        String email = sanitizeAndTrim(inquiry.getEmail());
        String phone = sanitizeAndTrim(inquiry.getPhone());
        String subject = sanitizeAndTrim(inquiry.getSubject());
        String additionalInfo = sanitizeAndTrim(inquiry.getAdditionalInfo());
        String message = sanitizeAndTrim(inquiry.getMessage());

        if (type == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Inquiry type is required"));
        }

        String normalizedType = type.toUpperCase();
        if (!"CONTACT".equals(normalizedType) && !"CAREERS".equals(normalizedType)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid inquiry type"));
        }

        if ("CONTACT".equals(normalizedType)) {
            if (name == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Name is required"));
            }
            if (email == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required"));
            }
            if (message == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Message is required"));
            }
        } else if ("CAREERS".equals(normalizedType)) {
            if (name == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Name is required"));
            }
            if (email == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required"));
            }
            if (phone == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Phone is required"));
            }
        }

        if (email != null && !EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email is invalid"));
        }

        if (name != null && name.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Name must be 255 characters or fewer"));
        }
        if (email != null && email.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email must be 255 characters or fewer"));
        }
        if (phone != null && phone.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Phone must be 255 characters or fewer"));
        }
        if (subject != null && subject.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Subject must be 255 characters or fewer"));
        }
        if (additionalInfo != null && additionalInfo.length() > 255) {
            return ResponseEntity.badRequest().body(Map.of("error", "Additional info must be 255 characters or fewer"));
        }

        inquiry.setType(normalizedType);
        inquiry.setName(name);
        inquiry.setEmail(email);
        inquiry.setPhone(phone);
        inquiry.setSubject(subject);
        inquiry.setAdditionalInfo(additionalInfo);
        inquiry.setMessage(message);

        Inquiry savedInquiry = inquiryRepository.save(inquiry);
        return ResponseEntity.ok(savedInquiry);
    }

    private String sanitizeAndTrim(String value) {
        if (value == null) {
            return null;
        }
        String clean = htmlSanitizerService.sanitizePlainText(value);
        return clean.isEmpty() ? null : clean;
    }

    // Admin endpoints
    @GetMapping
    public ResponseEntity<List<Inquiry>> getAllInquiries() {
        return ResponseEntity.ok(inquiryRepository.findAllByOrderByCreatedAtDesc());
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Inquiry> markAsRead(@PathVariable @NonNull Long id) {
        return inquiryRepository.findById(id).map(inquiry -> {
            inquiry.setRead(true);
            return ResponseEntity.ok(inquiryRepository.save(inquiry));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInquiry(@PathVariable @NonNull Long id) {
        if (!inquiryRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        inquiryRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}

