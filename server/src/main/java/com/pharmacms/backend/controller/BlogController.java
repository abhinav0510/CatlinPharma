package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Blog;
import com.pharmacms.backend.repository.BlogRepository;
import com.pharmacms.backend.security.StaffAccess;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/blogs")
@SuppressWarnings("null")
public class BlogController {

    private final BlogRepository blogRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public BlogController(BlogRepository blogRepository, HtmlSanitizerService htmlSanitizerService) {
        this.blogRepository = blogRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    // Public: Get all active blogs ordered by creation date
    @GetMapping
    public List<Blog> getActiveBlogs() {
        return blogRepository.findByIsActiveTrueOrderByCreatedAtDesc();
    }

    // Admin: Get all blogs (including inactive)
    @GetMapping("/admin")
    public List<Blog> getAllBlogsForAdmin() {
        return blogRepository.findAllByOrderByCreatedAtDesc();
    }

    // Public: Get blog by slug
    @GetMapping("/slug/{slug}")
    public ResponseEntity<Blog> getBlogBySlug(@PathVariable @NonNull String slug) {
        return blogRepository.findBySlug(slug)
                .filter(this::isVisible)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Public: Get blog by ID
    @GetMapping("/{id}")
    public ResponseEntity<Blog> getBlogById(@PathVariable @NonNull Long id) {
        return blogRepository.findById(id)
                .filter(this::isVisible)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Create blog
    @PostMapping
    public ResponseEntity<?> createBlog(@RequestBody Blog blog) {
        if (blog == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required"));
        }
        if (blog.getTitle() == null || blog.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (blog.getShortDescription() == null || blog.getShortDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Short description is required"));
        }
        if (blog.getContent() == null || blog.getContent().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Content is required"));
        }

        String cleanTitle = htmlSanitizerService.sanitizePlainText(blog.getTitle());
        String cleanShortDesc = htmlSanitizerService.sanitizePlainText(blog.getShortDescription());
        String cleanContent = htmlSanitizerService.sanitizeRichText(blog.getContent());

        if (cleanTitle.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (cleanShortDesc.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Short description is required"));
        }
        if (cleanContent.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Content is required"));
        }

        blog.setId(null); // always a new row, whatever the request body says
        blog.setCategory(htmlSanitizerService.sanitizePlainText(blog.getCategory()));
        blog.setTitle(cleanTitle);
        blog.setShortDescription(cleanShortDesc);
        blog.setContent(cleanContent);
        if (blog.getImageUrl() != null) blog.setImageUrl(htmlSanitizerService.sanitizeUrl(blog.getImageUrl(), "Image link"));
        if (blog.getImageLink() != null) blog.setImageLink(htmlSanitizerService.sanitizeUrl(blog.getImageLink(), "Cover photo link"));

        if (blog.getSlug() == null || blog.getSlug().trim().isEmpty()) {
            blog.setSlug(generateSlug(blog.getTitle(), null));
        } else {
            blog.setSlug(generateSlug(blog.getSlug().trim(), null));
        }

        Blog saved = blogRepository.save(blog);
        return ResponseEntity.ok(saved);
    }

    // Admin: Update blog
    @PutMapping("/{id}")
    public ResponseEntity<?> updateBlog(@PathVariable @NonNull Long id, @RequestBody Blog details) {
        var existingOpt = blogRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (details == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required"));
        }
        if (details.getTitle() == null || details.getTitle().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (details.getShortDescription() == null || details.getShortDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Short description is required"));
        }
        if (details.getContent() == null || details.getContent().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Content is required"));
        }

        String cleanTitle = htmlSanitizerService.sanitizePlainText(details.getTitle());
        String cleanShortDesc = htmlSanitizerService.sanitizePlainText(details.getShortDescription());
        String cleanContent = htmlSanitizerService.sanitizeRichText(details.getContent());

        if (cleanTitle.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
        }
        if (cleanShortDesc.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Short description is required"));
        }
        if (cleanContent.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Content is required"));
        }

        Blog blog = existingOpt.get();
        blog.setCategory(htmlSanitizerService.sanitizePlainText(details.getCategory()));
        blog.setTitle(cleanTitle);
        blog.setShortDescription(cleanShortDesc);
        blog.setContent(cleanContent);
        blog.setImageUrl(htmlSanitizerService.sanitizeUrl(details.getImageUrl(), "Image link"));
        blog.setImageLink(htmlSanitizerService.sanitizeUrl(details.getImageLink(), "Cover photo link"));

        if (details.getSlug() != null && !details.getSlug().trim().isEmpty()) {
            blog.setSlug(generateSlug(details.getSlug().trim(), id));
        } else {
            blog.setSlug(generateSlug(blog.getTitle(), id));
        }

        if (details.getIsActive() != null) {
            blog.setIsActive(details.getIsActive());
        }

        Blog updated = blogRepository.save(blog);
        return ResponseEntity.ok(updated);
    }

    // Admin: Delete blog
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBlog(@PathVariable @NonNull Long id) {
        return blogRepository.findById(id).map(blog -> {
            blogRepository.delete(blog);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    private String generateSlug(String input, Long currentId) {
        if (input == null) return "";
        String baseSlug = input.toLowerCase()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
        
        if (baseSlug.isEmpty()) {
            baseSlug = "post";
        }
        
        String slug = baseSlug;
        int count = 1;
        while (true) {
            var existing = blogRepository.findBySlug(slug);
            if (existing.isEmpty() || (currentId != null && existing.get().getId().equals(currentId))) {
                break;
            }
            slug = baseSlug + "-" + count;
            count++;
        }
        return slug;
    }

    private boolean isVisible(Blog blog) {
        return Boolean.TRUE.equals(blog.getIsActive()) || StaffAccess.isStaff();
    }
}
