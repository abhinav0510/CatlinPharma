package com.pharmacms.backend.social.service;

import com.pharmacms.backend.social.dto.SocialPostRequest;
import com.pharmacms.backend.social.entity.SocialPlatformStatus;
import com.pharmacms.backend.social.entity.SocialPost;
import com.pharmacms.backend.social.entity.SocialPostState;
import com.pharmacms.backend.social.provider.SocialPlatformProvider;
import com.pharmacms.backend.social.repository.SocialPlatformStatusRepository;
import com.pharmacms.backend.social.repository.SocialPostRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SocialPostService {

    private final SocialPostRepository postRepository;
    private final SocialPlatformStatusRepository statusRepository;
    private final Map<String, SocialPlatformProvider> providers;

    public SocialPostService(SocialPostRepository postRepository,
                             SocialPlatformStatusRepository statusRepository,
                             List<SocialPlatformProvider> providerList) {
        this.postRepository = postRepository;
        this.statusRepository = statusRepository;
        this.providers = providerList.stream()
                .collect(Collectors.toMap(p -> p.getPlatform().name(), p -> p));
    }

    public SocialPost createPost(SocialPostRequest request) {
        if (request.getBaseCaption() == null || request.getBaseCaption().isBlank()) {
            throw new IllegalArgumentException("Caption is required");
        }
        if (request.getPlatforms() == null || request.getPlatforms().isEmpty()
                || request.getPlatforms().stream().anyMatch(p -> p.getPlatform() == null)) {
            throw new IllegalArgumentException("Select at least one platform");
        }
        if (request.getScheduledTime() != null && !request.getScheduledTime().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Scheduled time must be in the future");
        }
        SocialPost post = new SocialPost();
        post.setBaseCaption(request.getBaseCaption());
        post.setMediaUrls(request.getMediaUrls() != null ? request.getMediaUrls() : new java.util.ArrayList<>());
        post.setScheduledTime(request.getScheduledTime());
        
        if (request.getScheduledTime() != null && request.getScheduledTime().isAfter(LocalDateTime.now())) {
            post.setStatus(SocialPostState.SCHEDULED);
        } else {
            post.setStatus(SocialPostState.DRAFT); // Or PUBLISHING if immediate, handled separately
        }

        if (request.getPlatforms() != null) {
            for (SocialPostRequest.PlatformRequest platformReq : request.getPlatforms()) {
                SocialPlatformStatus status = new SocialPlatformStatus();
                status.setPlatform(platformReq.getPlatform());
                status.setPlatformCaption(platformReq.getPlatformCaption());
                status.setStatus(post.getStatus());
                post.addPlatformStatus(status);
            }
        }

        return postRepository.save(post);
    }

    public List<SocialPost> getAllPosts() {
        return postRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "id"));
    }

    /** Platform name -> whether posts can really be published there. */
    public Map<String, Boolean> getConnections() {
        return providers.values().stream().collect(Collectors.toMap(p -> p.getPlatform().name(), SocialPlatformProvider::isConnected));
    }

    public SocialPost getPost(@org.springframework.lang.NonNull Long id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new java.util.NoSuchElementException("Post not found"));
    }

    public void publishPost(@org.springframework.lang.NonNull Long postId) {
        SocialPost post = getPost(postId);
        post.setStatus(SocialPostState.PUBLISHING);
        postRepository.save(post);

        boolean allSuccess = true;
        boolean anySuccess = false;

        for (SocialPlatformStatus status : post.getPlatformStatuses()) {
            if (status.getStatus() == SocialPostState.PUBLISHED) {
                continue; // Skip already published
            }
            
            status.setStatus(SocialPostState.PUBLISHING);
            statusRepository.save(status);

            SocialPlatformProvider provider = providers.get(status.getPlatform().name());
            if (provider != null) {
                try {
                    String platformPostId = provider.publishPost(status);
                    status.setPlatformPostId(platformPostId);
                    status.setStatus(SocialPostState.PUBLISHED);
                    status.setPublishedAt(LocalDateTime.now());
                    status.setErrorMessage(null);
                    anySuccess = true;
                } catch (Exception e) {
                    status.setStatus(SocialPostState.FAILED);
                    status.setErrorMessage(e.getMessage());
                    status.setRetryCount(status.getRetryCount() + 1);
                    allSuccess = false;
                }
            } else {
                status.setStatus(SocialPostState.FAILED);
                status.setErrorMessage("Provider not found for platform: " + status.getPlatform());
                allSuccess = false;
            }
            statusRepository.save(status);
        }

        if (allSuccess) {
            post.setStatus(SocialPostState.PUBLISHED);
        } else if (anySuccess) {
            post.setStatus(SocialPostState.PARTIALLY_PUBLISHED);
        } else {
            post.setStatus(SocialPostState.FAILED);
        }
        postRepository.save(post);
    }

    public void retryFailed(@org.springframework.lang.NonNull Long postId) {
        SocialPost post = getPost(postId);
        if (post.getStatus() == SocialPostState.FAILED || post.getStatus() == SocialPostState.PARTIALLY_PUBLISHED) {
            publishPost(postId);
        } else {
            throw new IllegalStateException("Post is not in a failed state");
        }
    }
}
