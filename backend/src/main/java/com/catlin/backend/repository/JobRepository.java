package com.catlin.backend.repository;

import com.catlin.backend.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
public interface JobRepository extends JpaRepository<Job, Long> {
}
