package com.catlin.backend.controller;

import com.catlin.backend.entity.GalleryPost;
import com.catlin.backend.repository.GalleryPostRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/gallery")
@SuppressWarnings("null")
public class GalleryPostController {

    private final GalleryPostRepository galleryPostRepository;

    public GalleryPostController(GalleryPostRepository galleryPostRepository) {
        this.galleryPostRepository = galleryPostRepository;
    }

    // Public: Get all active gallery posts (newest first)
    @GetMapping
    public List<GalleryPost> getActiveGalleryPosts() {
        return galleryPostRepository.findByIsActiveTrueOrderByCreatedAtDesc();
    }

    // Admin: Get all gallery posts (including inactive drafts)
    @GetMapping("/admin")
    public List<GalleryPost> getAllGalleryPostsForAdmin() {
        return galleryPostRepository.findAllByOrderByCreatedAtDesc();
    }

    // Public: Get gallery post by ID
    @GetMapping("/{id}")
    public ResponseEntity<GalleryPost> getGalleryPostById(@PathVariable @NonNull Long id) {
        return galleryPostRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Create new gallery post
    @PostMapping
    public GalleryPost createGalleryPost(@RequestBody @NonNull GalleryPost post) {
        return galleryPostRepository.save(post);
    }

    // Admin: Update gallery post
    @PutMapping("/{id}")
    public ResponseEntity<GalleryPost> updateGalleryPost(@PathVariable @NonNull Long id, @RequestBody @NonNull GalleryPost details) {
        return galleryPostRepository.findById(id).map(post -> {
            post.setTitle(details.getTitle());
            post.setDescription(details.getDescription());
            post.setImageUrls(details.getImageUrls());
            post.setIsActive(details.getIsActive());
            return ResponseEntity.ok(galleryPostRepository.save(post));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Admin: Delete gallery post
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteGalleryPost(@PathVariable @NonNull Long id) {
        return galleryPostRepository.findById(id).map(post -> {
            galleryPostRepository.delete(post);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
