package com.catlin.backend.social.provider;

import com.catlin.backend.social.entity.SocialPlatform;
import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class InstagramProvider implements SocialPlatformProvider {

    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.INSTAGRAM;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) throws Exception {
        // TODO: Implement actual Instagram Graph API call using OAuth2 credentials
        
        Thread.sleep(1000);
        return "IG-" + UUID.randomUUID().toString();
    }
}
