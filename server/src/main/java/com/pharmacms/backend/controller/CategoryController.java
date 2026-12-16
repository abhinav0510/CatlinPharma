package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Category;
import com.pharmacms.backend.repository.CategoryRepository;
import com.pharmacms.backend.repository.ProductRepository;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

import com.pharmacms.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/categories")
@SuppressWarnings("null")
public class CategoryController {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public CategoryController(CategoryRepository categoryRepository, ProductRepository productRepository, HtmlSanitizerService htmlSanitizerService) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    @GetMapping
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Category> getCategoryById(@PathVariable @NonNull Long id) {
        return categoryRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createCategory(@RequestBody Category category) {
        if (category == null || category.getName() == null || category.getName().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category name is required"));
        }

        String cleanName = htmlSanitizerService.sanitizePlainText(category.getName());
        if (cleanName.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category name is required"));
        }

        String rawSlug = category.getSlug() != null ? htmlSanitizerService.sanitizePlainText(category.getSlug()) : "";
        String slug = !rawSlug.isEmpty() ? generateSlug(rawSlug) : generateSlug(cleanName);

        if (slug.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Category slug is required"));
        }

        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Category name already exists"));
        }

        if (categoryRepository.existsBySlug(slug)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Category slug already exists"));
        }

        category.setId(null); // always a new row, whatever the request body says
        category.setName(cleanName);
        category.setSlug(slug);
        if (category.getIcon() != null) category.setIcon(htmlSanitizerService.sanitizeUrl(category.getIcon(), "Icon link"));
        if (category.getHeadline() != null) category.setHeadline(htmlSanitizerService.sanitizePlainText(category.getHeadline()));
        if (category.getDescription() != null) category.setDescription(htmlSanitizerService.sanitizePlainText(category.getDescription()));

        Category saved = categoryRepository.save(category);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCategory(@PathVariable @NonNull Long id, @RequestBody Category categoryDetails) {
        return categoryRepository.findById(id).map(category -> {
            if (categoryDetails == null || categoryDetails.getName() == null || categoryDetails.getName().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Category name is required"));
            }

            String cleanName = htmlSanitizerService.sanitizePlainText(categoryDetails.getName());
            if (cleanName.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Category name is required"));
            }

            String rawSlug = categoryDetails.getSlug() != null ? htmlSanitizerService.sanitizePlainText(categoryDetails.getSlug()) : "";
            String slug = !rawSlug.isEmpty() ? generateSlug(rawSlug) : generateSlug(cleanName);

            if (slug.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Category slug is required"));
            }

            if (categoryRepository.existsByNameIgnoreCaseAndIdNot(cleanName, id)) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Category name already exists"));
            }

            if (categoryRepository.existsBySlugAndIdNot(slug, id)) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "Category slug already exists"));
            }

            category.setName(cleanName);
            category.setSlug(slug);
            category.setIcon(htmlSanitizerService.sanitizeUrl(categoryDetails.getIcon(), "Icon link"));
            category.setHeadline(categoryDetails.getHeadline() != null ? htmlSanitizerService.sanitizePlainText(categoryDetails.getHeadline()) : null);
            category.setDescription(categoryDetails.getDescription() != null ? htmlSanitizerService.sanitizePlainText(categoryDetails.getDescription()) : null);

            Category updated = categoryRepository.save(category);
            return ResponseEntity.ok(updated);
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCategory(@PathVariable @NonNull Long id) {
        return categoryRepository.findById(id).map(category -> {
            if (productRepository.existsByCategoryId(id)) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "Cannot delete category because products are associated with it"));
            }
            categoryRepository.delete(category);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    private String generateSlug(String input) {
        if (input == null) return "";
        return input.toLowerCase()
                .trim()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
    }
}
