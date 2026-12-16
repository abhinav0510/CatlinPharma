package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Blog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BlogRepository extends JpaRepository<Blog, Long> {
    Optional<Blog> findBySlug(String slug);
    List<Blog> findByIsActiveTrueOrderByCreatedAtDesc();
    List<Blog> findAllByOrderByCreatedAtDesc();
    List<Blog> findByImageUrlOrContentContaining(String imageUrl, String content);
}
