package com.pharmacms.backend.social.controller;

import com.pharmacms.backend.social.dto.SocialPostRequest;
import com.pharmacms.backend.social.entity.SocialPost;
import com.pharmacms.backend.social.service.SocialPostService;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/social")
public class SocialPostController {

    private final SocialPostService postService;

    public SocialPostController(SocialPostService postService) {
        this.postService = postService;
    }

    @PostMapping("/posts")
    public ResponseEntity<SocialPost> createPost(@RequestBody @NonNull SocialPostRequest request) {
        SocialPost post = postService.createPost(request);
        return ResponseEntity.ok(post);
    }

    @GetMapping("/platforms")
    public java.util.Map<String, Boolean> getPlatforms() {
        return postService.getConnections();
    }

    @GetMapping("/posts")
    public ResponseEntity<List<SocialPost>> getAllPosts() {
        return ResponseEntity.ok(postService.getAllPosts());
    }

    @GetMapping("/posts/{id}")
    public ResponseEntity<SocialPost> getPost(@PathVariable @NonNull Long id) {
        return ResponseEntity.ok(postService.getPost(id));
    }

    @PostMapping("/posts/{id}/publish")
    public ResponseEntity<SocialPost> publishPost(@PathVariable @NonNull Long id) {
        postService.publishPost(id);
        return ResponseEntity.ok(postService.getPost(id)); // Return updated state
    }

    @PostMapping("/posts/{id}/retry")
    public ResponseEntity<SocialPost> retryFailed(@PathVariable @NonNull Long id) {
        postService.retryFailed(id);
        return ResponseEntity.ok(postService.getPost(id)); // Return updated state
    }
}
