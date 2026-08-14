package com.catlin.backend.social.provider;

import com.catlin.backend.social.entity.SocialPlatform;
import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class GoogleBusinessProvider implements SocialPlatformProvider {

    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.GOOGLE;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) throws Exception {
        // TODO: Implement actual Google Business Profile API call using OAuth2 credentials
        // Use RestTemplate or WebClient to call Google API
        
        // Simulating network delay and API response
        Thread.sleep(1000);
        
        // For now, return a mock ID to simulate success
        return "GMB-" + UUID.randomUUID().toString();
    }
}
