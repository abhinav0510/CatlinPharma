package com.catlin.backend.controller;

import com.catlin.backend.entity.Blog;
import com.catlin.backend.repository.BlogRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/blogs")
@SuppressWarnings("null")
public class BlogController {

    private final BlogRepository blogRepository;

    public BlogController(BlogRepository blogRepository) {
        this.blogRepository = blogRepository;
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
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Public: Get blog by ID
    @GetMapping("/{id}")
    public ResponseEntity<Blog> getBlogById(@PathVariable @NonNull Long id) {
        return blogRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Admin: Create blog
    @PostMapping
    public Blog createBlog(@RequestBody @NonNull Blog blog) {
        if (blog.getSlug() == null || blog.getSlug().trim().isEmpty()) {
            blog.setSlug(generateSlug(blog.getTitle(), null));
        } else {
            blog.setSlug(generateSlug(blog.getSlug(), null));
        }
        return blogRepository.save(blog);
    }

    // Admin: Update blog
    @PutMapping("/{id}")
    public ResponseEntity<Blog> updateBlog(@PathVariable @NonNull Long id, @RequestBody @NonNull Blog details) {
        return blogRepository.findById(id).map(blog -> {
            blog.setTitle(details.getTitle());
            if (details.getSlug() != null && !details.getSlug().trim().isEmpty()) {
                blog.setSlug(generateSlug(details.getSlug(), id));
            } else {
                blog.setSlug(generateSlug(details.getTitle(), id));
            }
            blog.setImageUrl(details.getImageUrl());
            blog.setImageLink(details.getImageLink());
            blog.setShortDescription(details.getShortDescription());
            blog.setContent(details.getContent());
            blog.setIsActive(details.getIsActive());
            return ResponseEntity.ok(blogRepository.save(blog));
        }).orElse(ResponseEntity.notFound().build());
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
}
