package com.catlin.backend.controller;

import com.catlin.backend.entity.Setting;
import com.catlin.backend.repository.SettingRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/settings")
@SuppressWarnings("null")
public class SettingsController {

    private final SettingRepository settingRepository;

    public SettingsController(SettingRepository settingRepository) {
        this.settingRepository = settingRepository;
    }

    @GetMapping
    public ResponseEntity<Map<String, String>> getAllSettings() {
        Map<String, String> settings = settingRepository.findAll()
                .stream()
                .collect(Collectors.toMap(
                    setting -> setting.getKey(), 
                    setting -> setting.getValue()
                ));
        return ResponseEntity.ok(settings);
    }

    @PostMapping
    public ResponseEntity<Void> updateSettings(@RequestBody Map<String, String> settingsMap) {
        // Find existing custom keys in the database starting with "about_custom_"
        List<String> dbCustomKeys = settingRepository.findAll().stream()
                .map(setting -> setting.getKey())
                .filter(key -> key.startsWith("about_custom_"))
                .collect(Collectors.toList());

        // Find keys that have been deleted in the UI (not in the incoming settingsMap)
        List<String> keysToDelete = dbCustomKeys.stream()
                .filter(key -> !settingsMap.containsKey(key))
                .collect(Collectors.toList());

        // Delete removed custom fields from DB
        if (!keysToDelete.isEmpty()) {
            settingRepository.deleteAllById(keysToDelete);
        }

        // Save or update current settings
        List<Setting> settings = settingsMap.entrySet().stream()
                .map(entry -> new Setting(entry.getKey(), entry.getValue()))
                .collect(Collectors.toList());
        
        settingRepository.saveAll(settings);
        return ResponseEntity.ok().build();
    }
}
