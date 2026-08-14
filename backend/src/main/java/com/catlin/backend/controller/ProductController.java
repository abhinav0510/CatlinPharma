package com.catlin.backend.controller;

import com.catlin.backend.entity.Product;
import com.catlin.backend.repository.ProductRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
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
    public List<Product> getProductsByCategorySlug(@PathVariable String slug) {
        return productRepository.findByCategorySlug(slug);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return productRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Product createProduct(@RequestBody Product product) {
        return productRepository.save(product);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Product> updateProduct(@PathVariable Long id, @RequestBody Product details) {
        return productRepository.findById(id).map(product -> {
            product.setName(details.getName());
            product.setDescription(details.getDescription());
            product.setDetailedDescription(details.getDetailedDescription());
            product.setIngredients(details.getIngredients());
            product.setUsageInstructions(details.getUsageInstructions());
            product.setSideEffects(details.getSideEffects());
            product.setImageUrl(details.getImageUrl());
            product.setIsFeatured(details.getIsFeatured());
            product.setIsActive(details.getIsActive());
            product.setCategory(details.getCategory());
            return ResponseEntity.ok(productRepository.save(product));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable Long id) {
        return productRepository.findById(id).map(product -> {
            productRepository.delete(product);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
