package com.catlin.backend.repository;

import com.catlin.backend.entity.GalleryPost;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GalleryPostRepository extends JpaRepository<GalleryPost, Long> {
    List<GalleryPost> findByIsActiveTrueOrderByCreatedAtDesc();
    List<GalleryPost> findAllByOrderByCreatedAtDesc();
}
