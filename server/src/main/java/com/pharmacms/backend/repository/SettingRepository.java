package com.pharmacms.backend.repository;

import com.pharmacms.backend.entity.Setting;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SettingRepository extends JpaRepository<Setting, String> {
    java.util.List<Setting> findByValueContaining(String value);
}
