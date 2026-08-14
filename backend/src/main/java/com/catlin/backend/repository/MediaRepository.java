package com.catlin.backend.repository;

import com.catlin.backend.entity.Media;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MediaRepository extends JpaRepository<Media, Long> {
    List<Media> findAllByOrderByUploadedAtDesc();
}
