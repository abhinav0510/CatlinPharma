package com.catlin.backend.controller;

import com.catlin.backend.entity.Media;
import com.catlin.backend.repository.MediaRepository;
import com.catlin.backend.service.FileStorageService;

import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/media")
public class MediaController {

    private final FileStorageService fileStorageService;
    private final MediaRepository mediaRepository;

    public MediaController(FileStorageService fileStorageService, MediaRepository mediaRepository) {
        this.fileStorageService = fileStorageService;
        this.mediaRepository = mediaRepository;
    }

    @PostMapping("/upload")
    public ResponseEntity<Media> uploadFile(@RequestParam("file") @NonNull MultipartFile file) {
        Media media = fileStorageService.storeFile(file);
        return ResponseEntity.ok(media);
    }

    @GetMapping
    public ResponseEntity<List<Media>> getAllMedia() {
        return ResponseEntity.ok(mediaRepository.findAllByOrderByUploadedAtDesc());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteMedia(@PathVariable @NonNull Long id) {
        return mediaRepository.findById(id).map(media -> {
            fileStorageService.deleteFile(media.getFileUrl());
            mediaRepository.delete(media);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}
