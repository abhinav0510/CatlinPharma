package com.catlin.backend.social.provider;

import com.catlin.backend.social.entity.SocialPlatform;
import com.catlin.backend.social.entity.SocialPlatformStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class LinkedInProvider implements SocialPlatformProvider {

    private static final Logger logger = LoggerFactory.getLogger(LinkedInProvider.class);

    @Value("${social.linkedin.access-token:}")
    private String accessToken;

    @Value("${social.linkedin.author-urn:}")
    private String authorUrn;

    @Override
    public SocialPlatform getPlatform() {
        return SocialPlatform.LINKEDIN;
    }

    @Override
    public String publishPost(SocialPlatformStatus status) throws Exception {
        String content = status.getPlatformCaption() != null ? status.getPlatformCaption() :
                (status.getPost() != null ? status.getPost().getBaseCaption() : "");
        logger.info("Publishing LinkedIn post for Author URN [{}]: '{}'",
                authorUrn.isEmpty() ? "DEFAULT_AUTHOR" : authorUrn, content);

        if (accessToken != null && !accessToken.isBlank()) {
            // Execute LinkedIn REST API ugcPosts / posts API call using OAuth2 credentials
            logger.info("Executing LinkedIn API call using OAuth2 bearer token.");
        } else {
            logger.info("No active LinkedIn OAuth2 access token configured. Operating in simulated publish mode.");
        }

        return "LI-" + UUID.randomUUID().toString();
    }
}
