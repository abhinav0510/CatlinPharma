package com.pharmacms.backend.controller;

import com.pharmacms.backend.billing.StockService;
import com.pharmacms.backend.entity.Category;
import com.pharmacms.backend.entity.Product;
import com.pharmacms.backend.repository.CategoryRepository;
import com.pharmacms.backend.repository.ProductRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.pharmacms.backend.security.StaffAccess;
import com.pharmacms.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/products")
@SuppressWarnings("null")
public class ProductController {

    private static final java.util.Set<String> PRESCRIPTION_TYPES =
            java.util.Set.of("OTC", "PRESCRIPTION", "SCHEDULE_H", "SCHEDULE_H1", "SCHEDULE_X");

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final HtmlSanitizerService htmlSanitizerService;
    private final StockService stock;

    public ProductController(ProductRepository productRepository, CategoryRepository categoryRepository, HtmlSanitizerService htmlSanitizerService, StockService stock) {
        this.stock = stock;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    @GetMapping
    public List<Product> getAllProducts() {
        // Visitors only ever receive active products
        return StaffAccess.isStaff() ? productRepository.findAll() : productRepository.findByIsActiveTrue();
    }
    
    @GetMapping("/active")
    public List<Product> getActiveProducts() {
        return productRepository.findByIsActiveTrue();
    }

    @GetMapping("/category/{slug}")
    public List<Product> getProductsByCategorySlug(@PathVariable @NonNull String slug) {
        return productRepository.findByCategorySlug(slug).stream().filter(this::isVisible).toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable @NonNull Long id) {
        return productRepository.findById(id)
                .filter(this::isVisible)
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

        product.setId(null); // always a new row, whatever the request body says
        product.setName(cleanName);
        product.setDescription(product.getDescription() != null ? htmlSanitizerService.sanitizePlainText(product.getDescription()) : null);
        product.setDetailedDescription(product.getDetailedDescription() != null ? htmlSanitizerService.sanitizePlainText(product.getDetailedDescription()) : null);
        product.setIngredients(product.getIngredients() != null ? htmlSanitizerService.sanitizePlainText(product.getIngredients()) : null);
        product.setUsageInstructions(product.getUsageInstructions() != null ? htmlSanitizerService.sanitizePlainText(product.getUsageInstructions()) : null);
        product.setSideEffects(product.getSideEffects() != null ? htmlSanitizerService.sanitizePlainText(product.getSideEffects()) : null);
        product.setPackSize(product.getPackSize() != null ? htmlSanitizerService.sanitizePlainText(product.getPackSize()) : null);
        product.setBrochureUrl(htmlSanitizerService.sanitizeUrl(product.getBrochureUrl(), "Brochure link"));
        product.setImageUrl(htmlSanitizerService.sanitizeUrl(product.getImageUrl(), "Image link"));
        product.setPrescriptionType(prescriptionType(product.getPrescriptionType()));
        product.setTherapeuticArea(htmlSanitizerService.sanitizePlainText(product.getTherapeuticArea()));
        product.setStorageConditions(htmlSanitizerService.sanitizePlainText(product.getStorageConditions()));
        product.setLicenseNumber(htmlSanitizerService.sanitizePlainText(product.getLicenseNumber()));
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
        product.setBrochureUrl(htmlSanitizerService.sanitizeUrl(details.getBrochureUrl(), "Brochure link"));
        product.setImageUrl(htmlSanitizerService.sanitizeUrl(details.getImageUrl(), "Image link"));
        product.setPrescriptionType(prescriptionType(details.getPrescriptionType()));
        product.setTherapeuticArea(htmlSanitizerService.sanitizePlainText(details.getTherapeuticArea()));
        product.setStorageConditions(htmlSanitizerService.sanitizePlainText(details.getStorageConditions()));
        product.setLicenseNumber(htmlSanitizerService.sanitizePlainText(details.getLicenseNumber()));
        product.setIsFeatured(details.getIsFeatured() != null ? details.getIsFeatured() : false);
        product.setIsActive(details.getIsActive() != null ? details.getIsActive() : true);
        product.setCategory(categoryOpt.get());

        return ResponseEntity.ok(productRepository.save(product));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable @NonNull Long id) {
        return productRepository.findById(id).map(product -> {
            if (stock.hasHistory(id)) {
                throw new IllegalStateException("This product has stock or sales records, which must be kept. Switch it to inactive instead.");
            }
            productRepository.delete(product);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    private boolean isVisible(Product product) {
        return Boolean.TRUE.equals(product.getIsActive()) || StaffAccess.isStaff();
    }

    private static String prescriptionType(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        if (!PRESCRIPTION_TYPES.contains(value)) {
            throw new IllegalArgumentException("Unknown prescription type: " + value);
        }
        return value;
    }
}
