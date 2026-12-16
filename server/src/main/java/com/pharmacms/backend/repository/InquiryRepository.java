package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Inquiry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InquiryRepository extends JpaRepository<Inquiry, Long> {
    List<Inquiry> findAllByOrderByCreatedAtDesc();
    List<Inquiry> findTop5ByTypeNotOrderByCreatedAtDesc(String type);
    long countByIsReadFalse();
    long countByTypeAndStatusNot(String type, String status);
    boolean existsByTypeAndEmailIgnoreCase(String type, String email);
}
