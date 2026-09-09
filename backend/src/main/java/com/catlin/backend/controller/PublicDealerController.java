package com.catlin.backend.controller;

import com.catlin.backend.dto.DealerDto;
import com.catlin.backend.service.DealerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dealers")
public class PublicDealerController {

    private final DealerService dealerService;

    public PublicDealerController(DealerService dealerService) {
        this.dealerService = dealerService;
    }

    @GetMapping
    public ResponseEntity<List<DealerDto>> getActiveDealers(
            @RequestParam(required = false) String search
    ) {
        // Return only active, non-deleted dealers for the public website
        List<DealerDto> dealers = dealerService.getAllDealers(search, true, false);
        return ResponseEntity.ok(dealers);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDealerById(@PathVariable Long id) {
        DealerDto dealer = dealerService.getDealerById(id);
        if (dealer == null || !Boolean.TRUE.equals(dealer.getIsActive())) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(dealer);
    }
}
