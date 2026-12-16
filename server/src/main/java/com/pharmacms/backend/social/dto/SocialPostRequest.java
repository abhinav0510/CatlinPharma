package com.pharmacms.backend.social.dto;

import com.pharmacms.backend.social.entity.SocialPlatform;
import java.time.LocalDateTime;
import java.util.List;

public class SocialPostRequest {

    private String baseCaption;
    private List<String> mediaUrls;
    private LocalDateTime scheduledTime;
    private List<PlatformRequest> platforms;

    public static class PlatformRequest {
        private SocialPlatform platform;
        private String platformCaption;

        public SocialPlatform getPlatform() {
            return platform;
        }

        public void setPlatform(SocialPlatform platform) {
            this.platform = platform;
        }

        public String getPlatformCaption() {
            return platformCaption;
        }

        public void setPlatformCaption(String platformCaption) {
            this.platformCaption = platformCaption;
        }
    }

    // Getters and Setters

    public String getBaseCaption() {
        return baseCaption;
    }

    public void setBaseCaption(String baseCaption) {
        this.baseCaption = baseCaption;
    }

    public List<String> getMediaUrls() {
        return mediaUrls;
    }

    public void setMediaUrls(List<String> mediaUrls) {
        this.mediaUrls = mediaUrls;
    }

    public LocalDateTime getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(LocalDateTime scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

    public List<PlatformRequest> getPlatforms() {
        return platforms;
    }

    public void setPlatforms(List<PlatformRequest> platforms) {
        this.platforms = platforms;
    }
}
