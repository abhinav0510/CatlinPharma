package com.pharmacms.backend.service;

import com.pharmacms.backend.entity.Media;
import com.pharmacms.backend.repository.MediaRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final long MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
    private static final Set<String> ALLOWED_EXTENSIONS = new HashSet<>(Arrays.asList(
            ".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".pdf"
    ));
    private static final Set<String> DANGEROUS_EXTENSIONS = new HashSet<>(Arrays.asList(
            ".exe", ".bat", ".cmd", ".ps1", ".sh", ".jar", ".php", ".jsp", ".html", ".htm",
            ".js", ".msi", ".dll", ".vbs", ".com", ".scr", ".asp", ".aspx", ".cgi", ".pl", ".py"
    ));

    private final Path fileStorageLocation;
    private final MediaRepository mediaRepository;

    public FileStorageService(MediaRepository mediaRepository, @Value("${file.upload-dir:uploads}") String uploadDirProperty) {
        this.mediaRepository = mediaRepository;
        this.fileStorageLocation = Paths.get(uploadDirProperty).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where uploaded files will be stored.", ex);
        }
    }

    public Media storeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Cannot upload an empty file.");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size exceeds maximum allowed limit of 25MB.");
        }

        String rawFileName = file.getOriginalFilename();
        if (rawFileName == null || rawFileName.trim().isEmpty()) {
            throw new IllegalArgumentException("Invalid file name.");
        }

        String originalFileName = StringUtils.cleanPath(rawFileName);
        if (originalFileName.contains("..")) {
            throw new IllegalArgumentException("Filename contains invalid path sequence: " + originalFileName);
        }

        String lowerOriginal = originalFileName.toLowerCase(Locale.ROOT);
        for (String dangerousExt : DANGEROUS_EXTENSIONS) {
            // whole segments only: "photo.php.png" is refused, "www.company.png" is fine
            if ((lowerOriginal + ".").contains(dangerousExt + ".")) {
                throw new IllegalArgumentException("File type not allowed due to security restriction: " + originalFileName);
            }
        }

        int lastDotIndex = originalFileName.lastIndexOf(".");
        if (lastDotIndex == -1) {
            throw new IllegalArgumentException("File must have a valid extension.");
        }

        String fileExtension = originalFileName.substring(lastDotIndex).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(fileExtension)) {
            throw new IllegalArgumentException("File extension '" + fileExtension + "' is not supported.");
        }

        // Validate actual file content / magic bytes
        String validatedContentType = validateMagicBytes(file, fileExtension);

        String newFileName = UUID.randomUUID().toString() + fileExtension;
        Path targetLocation = this.fileStorageLocation.resolve(newFileName).normalize();

        if (!targetLocation.startsWith(this.fileStorageLocation)) {
            throw new IllegalArgumentException("Cannot store file outside current directory.");
        }

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file " + originalFileName + ". Please try again!", ex);
        }

        try {
            String fileUrl = "/uploads/" + newFileName;
            Media media = new Media();
            media.setFileName(originalFileName);
            media.setFileUrl(fileUrl);
            media.setFileType(validatedContentType);
            media.setFileSize(file.getSize());

            return mediaRepository.save(media);
        } catch (Exception ex) {
            // Rollback physical file if DB insert fails
            try {
                Files.deleteIfExists(targetLocation);
            } catch (IOException e) {
                System.err.println("Failed to clean up file after DB save failure: " + targetLocation);
            }
            throw new RuntimeException("Could not save media database record for file " + originalFileName, ex);
        }
    }

    private String validateMagicBytes(MultipartFile file, String fileExtension) {
        byte[] header = new byte[512];
        int bytesRead;
        try (InputStream is = file.getInputStream()) {
            bytesRead = is.read(header, 0, header.length);
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read file header for content verification.");
        }

        if (bytesRead < 4) {
            throw new IllegalArgumentException("File payload is too short to be a valid media file.");
        }

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (fileExtension.equals(".png")) {
            if (bytesRead >= 8 && header[0] == (byte) 0x89 && header[1] == (byte) 0x50 &&
                header[2] == (byte) 0x4E && header[3] == (byte) 0x47 &&
                header[4] == (byte) 0x0D && header[5] == (byte) 0x0A &&
                header[6] == (byte) 0x1A && header[7] == (byte) 0x0A) {
                return "image/png";
            }
            throw new IllegalArgumentException("File content does not match PNG signature.");
        }

        // JPEG: FF D8 FF
        if (fileExtension.equals(".jpg") || fileExtension.equals(".jpeg")) {
            if (header[0] == (byte) 0xFF && header[1] == (byte) 0xD8 && header[2] == (byte) 0xFF) {
                return "image/jpeg";
            }
            throw new IllegalArgumentException("File content does not match JPEG signature.");
        }

        // GIF: 47 49 46 38
        if (fileExtension.equals(".gif")) {
            if (header[0] == (byte) 0x47 && header[1] == (byte) 0x49 &&
                header[2] == (byte) 0x46 && header[3] == (byte) 0x38) {
                return "image/gif";
            }
            throw new IllegalArgumentException("File content does not match GIF signature.");
        }

        // WEBP: RIFF ... WEBP
        if (fileExtension.equals(".webp")) {
            if (bytesRead >= 12 && header[0] == (byte) 0x52 && header[1] == (byte) 0x49 &&
                header[2] == (byte) 0x46 && header[3] == (byte) 0x46 &&
                header[8] == (byte) 0x57 && header[9] == (byte) 0x45 &&
                header[10] == (byte) 0x42 && header[11] == (byte) 0x50) {
                return "image/webp";
            }
            throw new IllegalArgumentException("File content does not match WEBP signature.");
        }

        // PDF: %PDF- (25 50 44 46 2D)
        if (fileExtension.equals(".pdf")) {
            if (header[0] == (byte) 0x25 && header[1] == (byte) 0x50 &&
                header[2] == (byte) 0x44 && header[3] == (byte) 0x46 && header[4] == (byte) 0x2D) {
                return "application/pdf";
            }
            throw new IllegalArgumentException("File content does not match PDF signature.");
        }

        // SVG: Text XML containing <svg
        if (fileExtension.equals(".svg")) {
            String content = new String(header, 0, bytesRead, StandardCharsets.UTF_8).toLowerCase(Locale.ROOT);
            if (content.contains("<svg") || (content.contains("<?xml") && content.contains("svg"))) {
                return "image/svg+xml";
            }
            throw new IllegalArgumentException("File content does not match SVG XML structure.");
        }

        throw new IllegalArgumentException("File content signature verification failed.");
    }

    public void deleteFile(String fileUrl) {
        if (fileUrl == null || !fileUrl.startsWith("/uploads/")) {
            return;
        }
        try {
            String fileName = fileUrl.substring("/uploads/".length());
            Path filePath = this.fileStorageLocation.resolve(fileName).normalize();
            if (filePath.startsWith(this.fileStorageLocation)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ex) {
            System.err.println("Error deleting file: " + fileUrl);
        }
    }
}

