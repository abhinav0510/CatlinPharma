package com.pharmacms.backend.social.service;

import com.pharmacms.backend.social.entity.SocialPost;
import com.pharmacms.backend.social.entity.SocialPostState;
import com.pharmacms.backend.social.repository.SocialPostRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@SuppressWarnings("null")
public class SocialPostScheduler {

    private final SocialPostRepository postRepository;
    private final SocialPostService postService;

    public SocialPostScheduler(SocialPostRepository postRepository, SocialPostService postService) {
        this.postRepository = postRepository;
        this.postService = postService;
    }

    @Scheduled(fixedRate = 60000) // Run every minute
    public void publishScheduledPosts() {
        List<SocialPost> scheduledPosts = postRepository.findByStatus(SocialPostState.SCHEDULED);
        LocalDateTime now = LocalDateTime.now();
        
        for (SocialPost post : scheduledPosts) {
            if (post.getScheduledTime() != null && !post.getScheduledTime().isAfter(now)) {
                postService.publishPost(post.getId());
            }
        }
    }
}
