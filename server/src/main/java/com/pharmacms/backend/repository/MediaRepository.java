package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Media;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MediaRepository extends JpaRepository<Media, Long> {
    List<Media> findAllByOrderByUploadedAtDesc();
}
