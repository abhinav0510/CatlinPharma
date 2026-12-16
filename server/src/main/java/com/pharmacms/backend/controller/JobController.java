package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Job;
import com.pharmacms.backend.repository.JobRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.pharmacms.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/jobs")
@SuppressWarnings("null")
public class JobController {

    private final JobRepository jobRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public JobController(JobRepository jobRepository, HtmlSanitizerService htmlSanitizerService) {
        this.jobRepository = jobRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    @GetMapping
    public List<Job> getAllJobs() {
        return jobRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Job> getJobById(@PathVariable @NonNull Long id) {
        return jobRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createJob(@RequestBody Job job) {
        if (job == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required"));
        }
        if (job.getPosition() == null || job.getPosition().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Job position is required"));
        }
        if (job.getLocation() == null || job.getLocation().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Location is required"));
        }
        if (job.getExperience() == null || job.getExperience().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Experience is required"));
        }
        if (job.getSalary() == null || job.getSalary().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Salary is required"));
        }
        if (job.getDescription() == null || job.getDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Job description is required"));
        }

        String cleanPosition = htmlSanitizerService.sanitizePlainText(job.getPosition());
        String cleanLocation = htmlSanitizerService.sanitizePlainText(job.getLocation());
        String cleanExperience = htmlSanitizerService.sanitizePlainText(job.getExperience());
        String cleanSalary = htmlSanitizerService.sanitizePlainText(job.getSalary());
        String cleanDescription = htmlSanitizerService.sanitizePlainText(job.getDescription());

        if (cleanPosition.isEmpty() || cleanLocation.isEmpty() || cleanExperience.isEmpty() || cleanSalary.isEmpty() || cleanDescription.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "All job fields are required and cannot be empty after sanitization"));
        }

        job.setId(null); // always a new row, whatever the request body says
        job.setPosition(cleanPosition);
        job.setLocation(cleanLocation);
        job.setExperience(cleanExperience);
        job.setSalary(cleanSalary);
        job.setDescription(cleanDescription);

        Job saved = jobRepository.save(job);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateJob(@PathVariable @NonNull Long id, @RequestBody Job jobDetails) {
        Optional<Job> existingOpt = jobRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        if (jobDetails == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Request body is required"));
        }
        if (jobDetails.getPosition() == null || jobDetails.getPosition().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Job position is required"));
        }
        if (jobDetails.getLocation() == null || jobDetails.getLocation().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Location is required"));
        }
        if (jobDetails.getExperience() == null || jobDetails.getExperience().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Experience is required"));
        }
        if (jobDetails.getSalary() == null || jobDetails.getSalary().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Salary is required"));
        }
        if (jobDetails.getDescription() == null || jobDetails.getDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Job description is required"));
        }

        String cleanPosition = htmlSanitizerService.sanitizePlainText(jobDetails.getPosition());
        String cleanLocation = htmlSanitizerService.sanitizePlainText(jobDetails.getLocation());
        String cleanExperience = htmlSanitizerService.sanitizePlainText(jobDetails.getExperience());
        String cleanSalary = htmlSanitizerService.sanitizePlainText(jobDetails.getSalary());
        String cleanDescription = htmlSanitizerService.sanitizePlainText(jobDetails.getDescription());

        if (cleanPosition.isEmpty() || cleanLocation.isEmpty() || cleanExperience.isEmpty() || cleanSalary.isEmpty() || cleanDescription.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "All job fields are required and cannot be empty after sanitization"));
        }

        Job job = existingOpt.get();
        job.setPosition(cleanPosition);
        job.setLocation(cleanLocation);
        job.setExperience(cleanExperience);
        job.setSalary(cleanSalary);
        job.setDescription(cleanDescription);

        Job updated = jobRepository.save(job);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteJob(@PathVariable @NonNull Long id) {
        return jobRepository.findById(id).map(job -> {
            jobRepository.delete(job);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }
}

