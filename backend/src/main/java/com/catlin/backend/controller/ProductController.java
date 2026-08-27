package com.catlin.backend.controller;

import com.catlin.backend.entity.Product;
import com.catlin.backend.repository.ProductRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@SuppressWarnings("null")
public class ProductController {

    private final ProductRepository productRepository;

    public ProductController(ProductRepository productRepository) {
        this.productRepository = productRepository;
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
    public Product createProduct(@RequestBody @NonNull Product product) {
        return productRepository.save(product);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable @NonNull Long id, @RequestBody @NonNull Product details) {
        return productRepository.findById(id).map(product -> {
            product.setName(details.getName());
            product.setDescription(details.getDescription());
            product.setDetailedDescription(details.getDetailedDescription());
            product.setIngredients(details.getIngredients());
            product.setUsageInstructions(details.getUsageInstructions());
            product.setSideEffects(details.getSideEffects());
            product.setPackSize(details.getPackSize());
            product.setImageUrl(details.getImageUrl());
            product.setIsFeatured(details.getIsFeatured());
            product.setIsActive(details.getIsActive());
            product.setCategory(details.getCategory());
            return ResponseEntity.ok(productRepository.save(product));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable @NonNull Long id) {
        return productRepository.findById(id).map(product -> {
            productRepository.delete(product);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
