package com.pharmacms.backend.controller;

import com.pharmacms.backend.dto.InquiryRequest;
import com.pharmacms.backend.entity.Inquiry;
import com.pharmacms.backend.repository.InquiryRepository;
import com.pharmacms.backend.security.RateLimiter;
import com.pharmacms.backend.service.HtmlSanitizerService;
import com.pharmacms.backend.service.InquiryNotificationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Set<String> TYPES = Set.of("CONTACT", "CAREERS", "DEALER", "NEWSLETTER", "ADVERSE_EVENT");
    private static final Set<String> MESSAGE_REQUIRED = Set.of("CONTACT", "DEALER", "ADVERSE_EVENT");
    private static final Set<String> PHONE_REQUIRED = Set.of("CAREERS", "DEALER", "ADVERSE_EVENT");
    private static final Set<String> STATUSES = Set.of("NEW", "CONTACTED", "QUALIFIED", "WON", "CLOSED");
    private static final int MAX_MESSAGE = 5000;

    private final InquiryRepository inquiryRepository;
    private final HtmlSanitizerService sanitizer;
    private final InquiryNotificationService notifications;
    private final RateLimiter rateLimiter;

    public InquiryController(InquiryRepository inquiryRepository, HtmlSanitizerService sanitizer,
                             InquiryNotificationService notifications, RateLimiter rateLimiter) {
        this.inquiryRepository = inquiryRepository;
        this.sanitizer = sanitizer;
        this.notifications = notifications;
        this.rateLimiter = rateLimiter;
    }

    // Public endpoint to submit inquiries
    @PostMapping
    public ResponseEntity<?> submitInquiry(@RequestBody InquiryRequest request, HttpServletRequest http) {
        if (!rateLimiter.tryAcquire("inquiry:" + RateLimiter.clientIp(http), 10, Duration.ofMinutes(10))) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", "Too many submissions. Please try again in a few minutes."));
        }

        String type = clean(request.type(), "Inquiry type", 30);
        require(type != null, "Inquiry type is required");
        type = type.toUpperCase();
        require(TYPES.contains(type), "Invalid inquiry type");

        // Build a new row from known fields only: a request must never be able to address an existing inquiry
        Inquiry inquiry = new Inquiry();
        inquiry.setType(type);
        inquiry.setName(clean(request.name(), "Name", 255));
        inquiry.setEmail(clean(request.email(), "Email", 255));
        inquiry.setPhone(clean(request.phone(), "Phone", 255));
        inquiry.setSubject(clean(request.subject(), "Subject", 255));
        inquiry.setAdditionalInfo(clean(request.additionalInfo(), "Additional info", 255));
        inquiry.setMessage(clean(request.message(), "Message", MAX_MESSAGE));

        require("NEWSLETTER".equals(type) || inquiry.getName() != null, "Name is required");
        require(inquiry.getEmail() != null, "Email is required");
        require(EMAIL_PATTERN.matcher(inquiry.getEmail()).matches(), "Email is invalid");
        require(!PHONE_REQUIRED.contains(type) || inquiry.getPhone() != null, "Phone is required");
        require(!MESSAGE_REQUIRED.contains(type) || inquiry.getMessage() != null, "Message is required");
        require(Boolean.TRUE.equals(request.consent()), "Please accept the privacy policy to continue");

        if ("NEWSLETTER".equals(type)) {
            inquiry.setSubject("Newsletter subscription");
            if (inquiryRepository.existsByTypeAndEmailIgnoreCase(type, inquiry.getEmail())) {
                return ResponseEntity.ok(Map.of("message", "Received"));
            }
        }
        inquiry.setConsentAt(LocalDateTime.now());
        Inquiry saved = inquiryRepository.save(inquiry);
        notifications.inquiryReceived(saved);
        return ResponseEntity.ok(Map.of("message", "Received", "reference", saved.getId()));
    }

    // Admin endpoints
    @GetMapping
    public List<Inquiry> getAllInquiries() {
        return inquiryRepository.findAllByOrderByCreatedAtDesc();
    }

    @PutMapping("/{id}/read")
    public Inquiry markAsRead(@PathVariable @NonNull Long id) {
        Inquiry inquiry = find(id);
        inquiry.setRead(true);
        return inquiryRepository.save(inquiry);
    }

    @PutMapping("/{id}")
    public Inquiry updateInquiry(@PathVariable @NonNull Long id, @RequestBody Map<String, String> changes) {
        Inquiry inquiry = find(id);
        if (changes.containsKey("status")) {
            String status = changes.get("status");
            require(status != null && STATUSES.contains(status), "Unknown status");
            inquiry.setStatus(status);
            inquiry.setRead(true);
        }
        if (changes.containsKey("notes")) {
            inquiry.setNotes(clean(changes.get("notes"), "Notes", MAX_MESSAGE));
        }
        inquiry.setUpdatedAt(LocalDateTime.now());
        return inquiryRepository.save(inquiry);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInquiry(@PathVariable @NonNull Long id) {
        Inquiry inquiry = find(id);
        // Safety reports have to be followed up, so they cannot disappear while still open
        if ("ADVERSE_EVENT".equals(inquiry.getType()) && !"CLOSED".equals(inquiry.getStatus())) {
            throw new IllegalStateException("Set this safety report to Closed before deleting it.");
        }
        inquiryRepository.delete(inquiry);
        return ResponseEntity.ok().build();
    }

    private Inquiry find(Long id) {
        return inquiryRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Inquiry not found"));
    }

    private String clean(String value, String label, int max) {
        String clean = sanitizer.sanitizePlainText(value);
        if (clean == null || clean.isEmpty()) return null;
        require(clean.length() <= max, label + " must be " + max + " characters or fewer");
        return clean;
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new IllegalArgumentException(message);
    }
}
