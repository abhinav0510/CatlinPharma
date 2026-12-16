package com.pharmacms.backend.social.provider;

import com.pharmacms.backend.social.entity.SocialPlatform;
import com.pharmacms.backend.social.entity.SocialPlatformStatus;
import org.springframework.stereotype.Service;

/** Placeholder until the company's LinkedIn developer app is approved. It reports failure instead of pretending. */
@Service
public class LinkedInProvider implements SocialPlatformProvider {
    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.LINKEDIN;
    }

    @Override
    public boolean isConnected() {
        return false;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) {
        throw new IllegalStateException("LinkedIn is not connected, so nothing was published.");
    }
}
