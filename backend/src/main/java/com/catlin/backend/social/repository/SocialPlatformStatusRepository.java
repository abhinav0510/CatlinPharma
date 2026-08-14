package com.catlin.backend.social.repository;

import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SocialPlatformStatusRepository extends JpaRepository<SocialPlatformStatus, Long> {
}
