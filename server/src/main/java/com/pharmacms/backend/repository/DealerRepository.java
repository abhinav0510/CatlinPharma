package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Dealer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DealerRepository extends JpaRepository<Dealer, Long> {
    List<Dealer> findByIsActiveTrueOrderByNameAsc();
    List<Dealer> findAllByOrderByNameAsc();
}
