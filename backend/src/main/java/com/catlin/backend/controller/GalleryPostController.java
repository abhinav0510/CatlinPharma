package com.catlin.backend.controller;

import com.catlin.backend.entity.GalleryPost;
import com.catlin.backend.repository.GalleryPostRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

import com.catlin.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/gallery")
@SuppressWarnings("null")
public class GalleryPostController {

    private final GalleryPostRepository galleryPostRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public GalleryPostController(GalleryPostRepository galleryPostRepository, HtmlSanitizerService htmlSanitizerService) {
        this.galleryPostRepository = galleryPostRepository;
        this.htmlSanitizerService = htmlSanitizerService;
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
    public ResponseEntity<?> createGalleryPost(@RequestBody GalleryPost post) {
        if (post == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Payload is required"));
        }
        if (post.getTitle() == null || post.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (post.getDescription() == null || post.getDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Description is required"));
        }

        String cleanTitle = htmlSanitizerService.sanitizePlainText(post.getTitle());
        String cleanDescription = htmlSanitizerService.sanitizeRichText(post.getDescription());

        if (cleanTitle.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (cleanDescription.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Description is required"));
        }

        post.setTitle(cleanTitle);
        post.setDescription(cleanDescription);
        if (post.getImageUrls() != null) {
            post.setImageUrls(htmlSanitizerService.sanitizePlainText(post.getImageUrls()));
        }

        return ResponseEntity.ok(galleryPostRepository.save(post));
    }

    // Admin: Update gallery post
    @PutMapping("/{id}")
    public ResponseEntity<?> updateGalleryPost(@PathVariable @NonNull Long id, @RequestBody GalleryPost details) {
        if (details == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Payload is required"));
        }
        if (details.getTitle() == null || details.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (details.getDescription() == null || details.getDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Description is required"));
        }

        String cleanTitle = htmlSanitizerService.sanitizePlainText(details.getTitle());
        String cleanDescription = htmlSanitizerService.sanitizeRichText(details.getDescription());

        if (cleanTitle.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (cleanDescription.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Description is required"));
        }

        return galleryPostRepository.findById(id).map(post -> {
            post.setTitle(cleanTitle);
            post.setDescription(cleanDescription);
            post.setImageUrls(details.getImageUrls() != null ? htmlSanitizerService.sanitizePlainText(details.getImageUrls()) : null);
            if (details.getIsActive() != null) {
                post.setIsActive(details.getIsActive());
            }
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
