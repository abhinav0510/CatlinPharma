package com.catlin.backend.repository;

import com.catlin.backend.entity.Dealer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DealerRepository extends JpaRepository<Dealer, Long> {

    Optional<Dealer> findByDealerCodeIgnoreCase(String dealerCode);

    boolean existsByDealerCodeIgnoreCase(String dealerCode);

    boolean existsByDealerCodeIgnoreCaseAndIdNot(String dealerCode, Long id);

    boolean existsByEmailIgnoreCaseAndIsDeletedFalse(String email);

    boolean existsByEmailIgnoreCaseAndIsDeletedFalseAndIdNot(String email, Long id);

    boolean existsByMobileNumberAndIsDeletedFalse(String mobileNumber);

    boolean existsByMobileNumberAndIsDeletedFalseAndIdNot(String mobileNumber, Long id);

    List<Dealer> findByIsDeletedFalseOrderByCreatedAtDesc();

    List<Dealer> findByIsDeletedFalseAndIsActiveOrderByCreatedAtDesc(Boolean isActive);

    @Query("SELECT d FROM Dealer d WHERE d.isDeleted = false " +
           "AND (:isActive IS NULL OR d.isActive = :isActive) " +
           "AND (:query IS NULL OR :query = '' OR " +
           "LOWER(d.name) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(d.dealerCode) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(d.contactPerson) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(d.mobileNumber) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(d.city) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(d.state) LIKE LOWER(CONCAT('%', :query, '%'))) " +
           "ORDER BY d.createdAt DESC")
    List<Dealer> searchDealers(@Param("query") String query, @Param("isActive") Boolean isActive);

    long countByIsDeletedFalse();

    long countByIsDeletedFalseAndIsActiveTrue();

    long countByIsDeletedFalseAndIsActiveFalse();
}
