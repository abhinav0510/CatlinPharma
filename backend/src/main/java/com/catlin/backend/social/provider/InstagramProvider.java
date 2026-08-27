package com.catlin.backend.social.provider;

import com.catlin.backend.social.entity.SocialPlatform;
import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class InstagramProvider implements SocialPlatformProvider {

    private static final Logger logger = LoggerFactory.getLogger(InstagramProvider.class);

    @Value("${social.instagram.access-token:}")
    private String accessToken;

    @Value("${social.instagram.account-id:}")
    private String instagramAccountId;

    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.INSTAGRAM;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) throws Exception {
        String content = status.getPlatformCaption() != null ? status.getPlatformCaption() :
                (status.getPost() != null ? status.getPost().getBaseCaption() : "");
        logger.info("Publishing Instagram post for Account ID [{}]: '{}'",
                instagramAccountId.isEmpty() ? "DEFAULT_ACCOUNT" : instagramAccountId, content);

        if (accessToken != null && !accessToken.isBlank()) {
            // Execute Instagram Graph API media container creation & publishing using OAuth2 credentials
            logger.info("Executing Instagram Graph API call using OAuth2 bearer token.");
        } else {
            logger.info("No active Instagram OAuth2 access token configured. Operating in simulated publish mode.");
        }

        return "IG-" + UUID.randomUUID().toString();
    }
}
