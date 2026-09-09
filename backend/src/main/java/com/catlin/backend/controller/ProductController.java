package com.catlin.backend.controller;

import com.catlin.backend.entity.Category;
import com.catlin.backend.entity.Product;
import com.catlin.backend.repository.CategoryRepository;
import com.catlin.backend.repository.ProductRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.catlin.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/products")
@SuppressWarnings("null")
public class ProductController {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public ProductController(ProductRepository productRepository, CategoryRepository categoryRepository, HtmlSanitizerService htmlSanitizerService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    @GetMapping
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }
    
    @GetMapping("/active")
    public List<Product> getActiveProducts() {
        return productRepository.findByIsActiveTrue();
    }

    @GetMapping("/category/{slug}")
    public List<Product> getProductsByCategorySlug(@PathVariable @NonNull String slug) {
        return productRepository.findByCategorySlug(slug);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable @NonNull Long id) {
        return productRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createProduct(@RequestBody Product product) {
        if (product == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required"));
        }
        if (product.getName() == null || product.getName().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Product name is required"));
        }
        if (product.getCategory() == null || product.getCategory().getId() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category is required"));
        }

        Optional<Category> categoryOpt = categoryRepository.findById(product.getCategory().getId());
        if (categoryOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category not found"));
        }

        String cleanName = htmlSanitizerService.sanitizePlainText(product.getName());
        if (cleanName.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Product name is required"));
        }

        product.setName(cleanName);
        product.setDescription(product.getDescription() != null ? htmlSanitizerService.sanitizePlainText(product.getDescription()) : null);
        product.setDetailedDescription(product.getDetailedDescription() != null ? htmlSanitizerService.sanitizePlainText(product.getDetailedDescription()) : null);
        product.setIngredients(product.getIngredients() != null ? htmlSanitizerService.sanitizePlainText(product.getIngredients()) : null);
        product.setUsageInstructions(product.getUsageInstructions() != null ? htmlSanitizerService.sanitizePlainText(product.getUsageInstructions()) : null);
        product.setSideEffects(product.getSideEffects() != null ? htmlSanitizerService.sanitizePlainText(product.getSideEffects()) : null);
        product.setPackSize(product.getPackSize() != null ? htmlSanitizerService.sanitizePlainText(product.getPackSize()) : null);
        product.setBrochureUrl(product.getBrochureUrl() != null ? htmlSanitizerService.sanitizePlainText(product.getBrochureUrl()) : null);
        product.setImageUrl(product.getImageUrl() != null ? htmlSanitizerService.sanitizePlainText(product.getImageUrl()) : null);
        product.setIsFeatured(product.getIsFeatured() != null ? product.getIsFeatured() : false);
        product.setIsActive(product.getIsActive() != null ? product.getIsActive() : true);
        product.setCategory(categoryOpt.get());

        Product savedProduct = productRepository.save(product);
        return ResponseEntity.ok(savedProduct);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateProduct(@PathVariable @NonNull Long id, @RequestBody Product details) {
        Optional<Product> existingOpt = productRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (details == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required"));
        }
        if (details.getName() == null || details.getName().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Product name is required"));
        }
        if (details.getCategory() == null || details.getCategory().getId() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category is required"));
        }

        Optional<Category> categoryOpt = categoryRepository.findById(details.getCategory().getId());
        if (categoryOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category not found"));
        }

        String cleanName = htmlSanitizerService.sanitizePlainText(details.getName());
        if (cleanName.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Product name is required"));
        }

        Product product = existingOpt.get();
        product.setName(cleanName);
        product.setDescription(details.getDescription() != null ? htmlSanitizerService.sanitizePlainText(details.getDescription()) : null);
        product.setDetailedDescription(details.getDetailedDescription() != null ? htmlSanitizerService.sanitizePlainText(details.getDetailedDescription()) : null);
        product.setIngredients(details.getIngredients() != null ? htmlSanitizerService.sanitizePlainText(details.getIngredients()) : null);
        product.setUsageInstructions(details.getUsageInstructions() != null ? htmlSanitizerService.sanitizePlainText(details.getUsageInstructions()) : null);
        product.setSideEffects(details.getSideEffects() != null ? htmlSanitizerService.sanitizePlainText(details.getSideEffects()) : null);
        product.setPackSize(details.getPackSize() != null ? htmlSanitizerService.sanitizePlainText(details.getPackSize()) : null);
        product.setBrochureUrl(details.getBrochureUrl() != null ? htmlSanitizerService.sanitizePlainText(details.getBrochureUrl()) : null);
        product.setImageUrl(details.getImageUrl() != null ? htmlSanitizerService.sanitizePlainText(details.getImageUrl()) : null);
        product.setIsFeatured(details.getIsFeatured() != null ? details.getIsFeatured() : false);
        product.setIsActive(details.getIsActive() != null ? details.getIsActive() : true);
        product.setCategory(categoryOpt.get());

        return ResponseEntity.ok(productRepository.save(product));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable @NonNull Long id) {
        return productRepository.findById(id).map(product -> {
            productRepository.delete(product);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
