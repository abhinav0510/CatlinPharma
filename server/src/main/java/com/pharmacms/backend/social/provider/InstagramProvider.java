package com.pharmacms.backend.social.provider;

import com.pharmacms.backend.social.entity.SocialPlatform;
import com.pharmacms.backend.social.entity.SocialPlatformStatus;
import org.springframework.stereotype.Service;

/** Placeholder until the company's Instagram developer app is approved. It reports failure instead of pretending. */
@Service
public class InstagramProvider implements SocialPlatformProvider {
    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.INSTAGRAM;
    }

    @Override
    public boolean isConnected() {
        return false;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) {
        throw new IllegalStateException("Instagram is not connected, so nothing was published.");
    }
}
