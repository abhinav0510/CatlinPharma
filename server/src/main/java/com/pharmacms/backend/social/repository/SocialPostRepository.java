package com.pharmacms.backend.social.repository;

import com.pharmacms.backend.social.entity.SocialPost;
import com.pharmacms.backend.social.entity.SocialPostState;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SocialPostRepository extends JpaRepository<SocialPost, Long> {
    List<SocialPost> findByStatus(SocialPostState status);
}
