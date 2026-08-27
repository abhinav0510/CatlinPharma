package com.catlin.backend.social.repository;

import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.springframework.data.jpa.repository.JpaRepository;
public interface SocialPlatformStatusRepository extends JpaRepository<SocialPlatformStatus, Long> {
}
