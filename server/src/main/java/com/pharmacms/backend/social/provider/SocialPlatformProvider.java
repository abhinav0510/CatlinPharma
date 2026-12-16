package com.pharmacms.backend.social.provider;

import com.pharmacms.backend.social.entity.SocialPlatform;
import com.pharmacms.backend.social.entity.SocialPlatformStatus;

public interface SocialPlatformProvider {

    /**
     * Identifies the platform this provider supports.
     */
    SocialPlatform getPlatform();

    /** Whether this provider can really publish. */
    boolean isConnected();

    /**
     * Publishes a post to the platform.
     * @param status The status entity which holds caption and media.
     * @return The ID of the post returned by the platform, or throw an exception if failed.
     */
    String publishPost(SocialPlatformStatus status) throws Exception;

}
