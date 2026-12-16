package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByCategorySlug(String slug);
    List<Product> findByIsFeaturedTrue();
    List<Product> findByIsActiveTrue();
    long countByIsActiveTrue();
    boolean existsByCategoryId(Long categoryId);
    List<Product> findByImageUrlOrBrochureUrl(String imageUrl, String brochureUrl);
}
