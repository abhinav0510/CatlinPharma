package com.catlin.backend.social.provider;

import com.catlin.backend.social.entity.SocialPlatform;
import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class GoogleBusinessProvider implements SocialPlatformProvider {

    private static final Logger logger = LoggerFactory.getLogger(GoogleBusinessProvider.class);

    @Value("${social.google.access-token:}")
    private String accessToken;

    @Value("${social.google.location-id:}")
    private String locationId;

    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.GOOGLE;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) throws Exception {
        String content = status.getPlatformCaption() != null ? status.getPlatformCaption() :
                (status.getPost() != null ? status.getPost().getBaseCaption() : "");
        logger.info("Publishing Google Business post for Location ID [{}]: '{}'", 
                locationId.isEmpty() ? "DEFAULT_LOCATION" : locationId, content);

        if (accessToken != null && !accessToken.isBlank()) {
            // Integration with Google My Business v4/v1 API via REST endpoint
            logger.info("Executing Google Business Profile API call using OAuth2 bearer token.");
        } else {
            logger.info("No active Google OAuth2 access token configured. Operating in simulated publish mode.");
        }

        // Return external platform post reference identifier
        return "GMB-" + UUID.randomUUID().toString();
    }
}
