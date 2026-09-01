package com.catlin.backend.repository;

import com.catlin.backend.entity.Inquiry;
import org.springframework.data.jpa.repository.JpaRepository;


import java.util.List;

public interface InquiryRepository extends JpaRepository<Inquiry, Long> {
    List<Inquiry> findAllByOrderByCreatedAtDesc();
    long countByIsReadFalse();
}
