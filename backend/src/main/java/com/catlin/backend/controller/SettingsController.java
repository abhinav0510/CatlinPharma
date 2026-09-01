package com.catlin.backend.controller;

import com.catlin.backend.entity.Setting;
import com.catlin.backend.repository.SettingRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.catlin.backend.service.HtmlSanitizerService;

@RestController
@RequestMapping("/api/settings")
@SuppressWarnings("null")
public class SettingsController {

    private final SettingRepository settingRepository;
    private final HtmlSanitizerService htmlSanitizerService;

    public SettingsController(SettingRepository settingRepository, HtmlSanitizerService htmlSanitizerService) {
        this.settingRepository = settingRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    @GetMapping
    public ResponseEntity<Map<String, String>> getAllSettings() {
        Map<String, String> settings = new LinkedHashMap<>();
        for (Setting setting : settingRepository.findAll()) {
            if (setting.getKey() != null && !setting.getKey().trim().isEmpty()) {
                String val = setting.getValue() != null ? setting.getValue() : "";
                settings.put(setting.getKey().trim(), val);
            }
        }
        return ResponseEntity.ok(settings);
    }

    @PostMapping
    public ResponseEntity<?> updateSettings(@RequestBody(required = false) Map<String, String> settingsMap) {
        if (settingsMap == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Settings payload is required"));
        }

        // Find existing custom keys in the database starting with "about_custom_"
        List<String> dbCustomKeys = settingRepository.findAll().stream()
                .map(setting -> setting.getKey())
                .filter(key -> key != null && key.startsWith("about_custom_"))
                .collect(Collectors.toList());

        // Find keys that have been deleted in the UI (not in the incoming settingsMap)
        List<String> keysToDelete = dbCustomKeys.stream()
                .filter(key -> !settingsMap.containsKey(key))
                .collect(Collectors.toList());

        // Delete removed custom fields from DB
        if (!keysToDelete.isEmpty()) {
            settingRepository.deleteAllById(keysToDelete);
        }

        // Save or update current settings (ignore null/blank keys, sanitize string values)
        List<Setting> settingsToSave = new ArrayList<>();
        for (Map.Entry<String, String> entry : settingsMap.entrySet()) {
            if (entry.getKey() != null && !entry.getKey().trim().isEmpty()) {
                String cleanKey = htmlSanitizerService.sanitizePlainText(entry.getKey());
                String rawVal = entry.getValue() != null ? entry.getValue() : "";
                String cleanValue = htmlSanitizerService.sanitizeRichText(rawVal);
                if (!cleanKey.isEmpty()) {
                    settingsToSave.add(new Setting(cleanKey, cleanValue));
                }
            }
        }
        
        settingRepository.saveAll(settingsToSave);
        return ResponseEntity.ok(Map.of("message", "Settings updated successfully"));
    }
}

