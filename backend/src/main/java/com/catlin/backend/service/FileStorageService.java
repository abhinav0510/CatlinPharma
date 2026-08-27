package com.catlin.backend.service;

import com.catlin.backend.entity.Media;
import com.catlin.backend.repository.MediaRepository;

import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path fileStorageLocation;
    private final MediaRepository mediaRepository;

    public FileStorageService(MediaRepository mediaRepository) {
        this.mediaRepository = mediaRepository;
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    public Media storeFile(MultipartFile file) {
        String rawFileName = file.getOriginalFilename();
        String originalFileName = StringUtils.cleanPath(rawFileName != null ? rawFileName : "unknown_file");
        
        try {
            if(originalFileName.contains("..")) {
                throw new RuntimeException("Sorry! Filename contains invalid path sequence " + originalFileName);
            }
            
            String fileExtension = "";
            int lastDotIndex = originalFileName.lastIndexOf(".");
            if(lastDotIndex != -1) {
                fileExtension = originalFileName.substring(lastDotIndex);
            }
            
            String newFileName = UUID.randomUUID().toString() + fileExtension;
            Path targetLocation = this.fileStorageLocation.resolve(newFileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            
            String fileUrl = "/uploads/" + newFileName;

            Media media = new Media();
            media.setFileName(originalFileName);
            media.setFileUrl(fileUrl);
            media.setFileType(file.getContentType());
            media.setFileSize(file.getSize());
            
            return mediaRepository.save(media);
            
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file " + originalFileName + ". Please try again!", ex);
        }
    }
    
    public void deleteFile(String fileUrl) {
        try {
            String fileName = fileUrl.replace("/uploads/", "");
            Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
            Files.deleteIfExists(filePath);
        } catch (IOException ex) {
            System.err.println("Error deleting file: " + fileUrl);
        }
    }
}
