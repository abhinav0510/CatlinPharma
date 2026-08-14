package com.catlin.backend.controller;

import com.catlin.backend.repository.CategoryRepository;
import com.catlin.backend.repository.ProductRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public DashboardController(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalProducts", productRepository.count());
        stats.put("activeProducts", productRepository.findByIsActiveTrue().size());
        stats.put("totalCategories", categoryRepository.count());
        stats.put("pendingInquiries", 12); // Static for now
        stats.put("websiteVisitors", "2,400"); // Static for now
        
        return ResponseEntity.ok(stats);
    }
}
