package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.GalleryPost;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GalleryPostRepository extends JpaRepository<GalleryPost, Long> {
    List<GalleryPost> findByIsActiveTrueOrderByCreatedAtDesc();
    List<GalleryPost> findAllByOrderByCreatedAtDesc();
    List<GalleryPost> findByImageUrlsContainingOrDescriptionContaining(String imageUrls, String description);
}
