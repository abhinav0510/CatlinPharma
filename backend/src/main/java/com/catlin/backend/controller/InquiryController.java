package com.catlin.backend.controller;

import com.catlin.backend.entity.Inquiry;
import com.catlin.backend.repository.InquiryRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {

    private final InquiryRepository inquiryRepository;

    public InquiryController(InquiryRepository inquiryRepository) {
        this.inquiryRepository = inquiryRepository;
    }

    // Public endpoint to submit inquiries
    @PostMapping
    public ResponseEntity<Inquiry> submitInquiry(@RequestBody @NonNull Inquiry inquiry) {
        Inquiry savedInquiry = inquiryRepository.save(inquiry);
        return ResponseEntity.ok(savedInquiry);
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
