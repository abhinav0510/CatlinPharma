package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Dealer;
import com.pharmacms.backend.repository.DealerRepository;
import com.pharmacms.backend.security.StaffAccess;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/dealers")
public class DealerController {
    private final DealerRepository dealerRepository;
    private final HtmlSanitizerService sanitizer;

    public DealerController(DealerRepository dealerRepository, HtmlSanitizerService sanitizer) {
        this.dealerRepository = dealerRepository;
        this.sanitizer = sanitizer;
    }

    /** Visitors get active dealers; signed-in staff also get hidden ones. */
    @GetMapping
    public List<Dealer> getDealers() {
        return StaffAccess.isStaff() ? dealerRepository.findAllByOrderByNameAsc() : dealerRepository.findByIsActiveTrueOrderByNameAsc();
    }

    @PostMapping
    public Dealer create(@RequestBody Dealer details) {
        return save(new Dealer(), details);
    }

    @PutMapping("/{id}")
    public Dealer update(@PathVariable @NonNull Long id, @RequestBody Dealer details) {
        return save(find(id), details);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable @NonNull Long id) {
        dealerRepository.delete(find(id));
        return ResponseEntity.ok().build();
    }

    private Dealer save(Dealer dealer, Dealer details) {
        dealer.setName(required(details.getName(), "Dealer name"));
        dealer.setCity(required(details.getCity(), "City"));
        dealer.setState(required(details.getState(), "State"));
        dealer.setContactPerson(sanitizer.sanitizePlainText(details.getContactPerson()));
        dealer.setPhone(sanitizer.sanitizePlainText(details.getPhone()));
        dealer.setEmail(sanitizer.sanitizePlainText(details.getEmail()));
        dealer.setAddress(sanitizer.sanitizePlainText(details.getAddress()));
        dealer.setLicenseNumber(sanitizer.sanitizePlainText(details.getLicenseNumber()));
        dealer.setGstin(sanitizer.sanitizePlainText(details.getGstin()));
        dealer.setIsActive(details.getIsActive() == null || details.getIsActive());
        return dealerRepository.save(dealer);
    }

    private Dealer find(Long id) {
        return dealerRepository.findById(id).orElseThrow(() -> new NoSuchElementException("Dealer not found"));
    }

    private String required(String value, String label) {
        String clean = sanitizer.sanitizePlainText(value);
        if (clean == null || clean.isEmpty()) throw new IllegalArgumentException(label + " is required");
        return clean;
    }
}
