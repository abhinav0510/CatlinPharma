package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
public interface JobRepository extends JpaRepository<Job, Long> {
}
