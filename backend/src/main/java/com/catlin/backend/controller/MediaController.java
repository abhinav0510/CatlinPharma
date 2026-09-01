package com.catlin.backend.controller;

import com.catlin.backend.entity.Media;
import com.catlin.backend.entity.Product;
import com.catlin.backend.repository.MediaRepository;
import com.catlin.backend.repository.ProductRepository;
import com.catlin.backend.service.FileStorageService;

import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/media")
public class MediaController {

    private final FileStorageService fileStorageService;
    private final MediaRepository mediaRepository;
    private final ProductRepository productRepository;

    public MediaController(FileStorageService fileStorageService, MediaRepository mediaRepository, ProductRepository productRepository) {
        this.fileStorageService = fileStorageService;
        this.mediaRepository = mediaRepository;
        this.productRepository = productRepository;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(@RequestParam(value = "file", required = false) MultipartFile file) {
        if (file == null || file.isEmpty()) {
            Map<String, String> err = new java.util.HashMap<>();
            err.put("error", "Cannot upload an empty file.");
            return ResponseEntity.badRequest().body(err);
        }
        Media media = fileStorageService.storeFile(file);
        return ResponseEntity.ok(media);
    }

    @GetMapping
    public ResponseEntity<List<Media>> getAllMedia() {
        return ResponseEntity.ok(mediaRepository.findAllByOrderByUploadedAtDesc());
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteMedia(@PathVariable @NonNull Long id) {
        return mediaRepository.findById(id).map(media -> {
            String fileUrl = media.getFileUrl();
            if (fileUrl != null && !fileUrl.trim().isEmpty()) {
                List<Product> referencingProducts = productRepository.findByImageUrl(fileUrl);
                if (!referencingProducts.isEmpty()) {
                    for (Product product : referencingProducts) {
                        product.setImageUrl(null);
                    }
                    productRepository.saveAll(referencingProducts);
                }
            }
            mediaRepository.delete(media);
            fileStorageService.deleteFile(fileUrl);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleIllegalArgument(IllegalArgumentException ex) {
        java.util.Map<String, String> error = new java.util.HashMap<>();
        error.put("error", ex.getMessage());
        return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST).body(error);
    }

    @ExceptionHandler({org.springframework.web.multipart.MaxUploadSizeExceededException.class, org.springframework.web.multipart.MultipartException.class})
    public ResponseEntity<?> handleMaxSizeExceeded(Exception ex) {
        java.util.Map<String, String> error = new java.util.HashMap<>();
        error.put("error", "File size exceeds maximum allowed limit of 25MB.");
        return ResponseEntity.status(org.springframework.http.HttpStatus.PAYLOAD_TOO_LARGE).body(error);
    }
}


