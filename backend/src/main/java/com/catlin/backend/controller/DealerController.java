package com.catlin.backend.controller;

import com.catlin.backend.dto.DealerDto;
import com.catlin.backend.service.DealerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/dealers")
public class DealerController {

    private final DealerService dealerService;

    public DealerController(DealerService dealerService) {
        this.dealerService = dealerService;
    }

    @GetMapping
    public ResponseEntity<List<DealerDto>> getAllDealers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false, defaultValue = "false") boolean includeDeleted
    ) {
        Boolean isActive = null;
        if ("ACTIVE".equalsIgnoreCase(status)) {
            isActive = true;
        } else if ("INACTIVE".equalsIgnoreCase(status)) {
            isActive = false;
        }
        List<DealerDto> dealers = dealerService.getAllDealers(search, isActive, includeDeleted);
        return ResponseEntity.ok(dealers);
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        return ResponseEntity.ok(dealerService.getDealerStats());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDealerById(@PathVariable @NonNull Long id) {
        DealerDto dealer = dealerService.getDealerById(id);
        if (dealer == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Dealer not found"));
        }
        return ResponseEntity.ok(dealer);
    }

    @PostMapping
    public ResponseEntity<?> createDealer(@RequestBody DealerDto dealerDto) {
        DealerDto created = dealerService.createDealer(dealerDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateDealer(@PathVariable @NonNull Long id, @RequestBody DealerDto dealerDto) {
        DealerDto updated = dealerService.updateDealer(id, dealerDto);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDealer(@PathVariable @NonNull Long id) {
        dealerService.softDeleteDealer(id);
        return ResponseEntity.ok(Map.of("message", "Dealer removed successfully"));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> toggleStatus(@PathVariable @NonNull Long id) {
        DealerDto updated = dealerService.toggleDealerStatus(id);
        return ResponseEntity.ok(updated);
    }
}
