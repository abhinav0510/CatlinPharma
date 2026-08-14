package com.catlin.backend.social.provider;

import com.catlin.backend.social.entity.SocialPlatform;
import com.catlin.backend.social.entity.SocialPlatformStatus;

public interface SocialPlatformProvider {

    /**
     * Identifies the platform this provider supports.
     */
    SocialPlatform getPlatform();

    /**
     * Publishes a post to the platform.
     * @param status The status entity which holds caption and media.
     * @return The ID of the post returned by the platform, or throw an exception if failed.
     */
    String publishPost(SocialPlatformStatus status) throws Exception;

}
