package com.pharmacms.backend.controller;

import com.pharmacms.backend.billing.CustomerController;
import com.pharmacms.backend.entity.Setting;
import com.pharmacms.backend.security.StaffAccess;
import com.pharmacms.backend.repository.SettingRepository;
import com.pharmacms.backend.service.HtmlSanitizerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
    private static final Set<String> RICH_TEXT_PAGES = Set.of("privacy_policy", "terms_conditions");
    private static final Set<String> LINKS = Set.of("logo_url", "hero_image_url", "facebook_url", "twitter_url", "linkedin_url", "instagram_url");

    private final SettingRepository settingRepository;
    private final HtmlSanitizerService sanitizer;

    public SettingsController(SettingRepository settingRepository, HtmlSanitizerService sanitizer) {
        this.settingRepository = settingRepository;
        this.sanitizer = sanitizer;
    }

    @GetMapping
    public Map<String, String> getAllSettings() {
        Map<String, String> settings = new LinkedHashMap<>();
        for (Setting setting : settingRepository.findAll()) {
            // Invoice details such as bank accounts are for staff only
            if ((setting.getKey().startsWith("invoice_") || setting.getKey().startsWith("crm_")) && !StaffAccess.isSignedIn()) continue;
            settings.put(setting.getKey(), setting.getValue() != null ? setting.getValue() : "");
        }
        return settings;
    }

    /** Saves the settings that are present. A custom "about" section is removed by sending null for it. */
    @PostMapping
    public ResponseEntity<?> updateSettings(@RequestBody(required = false) Map<String, String> changes) {
        if (changes == null) {
            throw new IllegalArgumentException("Settings payload is required");
        }
        Map<String, String> cleaned = new LinkedHashMap<>();
        changes.forEach((key, value) -> {
            if (key == null || !key.matches("[a-z0-9_]{1,100}")) {
                throw new IllegalArgumentException("Invalid setting name: " + key);
            }
            String clean = value == null ? null : clean(key, value);
            check(key, clean);
            cleaned.put(key, clean);
        });
        cleaned.forEach((key, value) -> {
            if (value == null && key.startsWith("about_custom_")) {
                settingRepository.findById(key).ifPresent(settingRepository::delete);
            } else {
                settingRepository.save(new Setting(key, value == null ? "" : value));
            }
        });
        return ResponseEntity.ok(Map.of("message", "Settings updated successfully"));
    }

    private void check(String key, String value) {
        if (com.pharmacms.backend.core.Modules.KEYS.contains(key) && !StaffAccess.isSuperAdmin()
                && !settingRepository.findById(key).map(Setting::getValue).orElse("").equals(value == null ? "" : value)) {
            throw new IllegalArgumentException("Only a super admin can switch modules on or off");
        }
        if (value == null || value.isEmpty()) return;
        boolean ok = switch (key) {
            case "company_gstin" -> value.matches(CustomerController.GSTIN);
            case "gst_scheme" -> Set.of("REGULAR", "COMPOSITION").contains(value);
            case "business_type" -> Set.of("MANUFACTURER", "DISTRIBUTOR", "SHOP").contains(value);
            case "crm_km_rate", "crm_discount_limit" -> value.matches("\\d{1,3}(\\.\\d{1,2})?");
            case "crm_visit_radius" -> value.matches("[1-9]\\d{1,4}");
            case "billing_enabled", "module_crm", "module_field", "module_promotion", "module_distribution", "module_analytics" -> Set.of("true", "false").contains(value);
            case "invoice_prefix" -> value.matches("[A-Z0-9]{1,3}") && !value.equals("CN"); // CN numbers the credit notes
            case "theme_primary", "theme_dark", "theme_accent" -> value.matches("#[0-9a-fA-F]{6}");
            default -> true;
        };
        if (!ok) throw new IllegalArgumentException("Invalid value for " + key.replace('_', ' ') + ": " + value);
    }

    private String clean(String key, String value) {
        if (LINKS.contains(key)) {
            String url = sanitizer.sanitizeUrl(value, key.replace('_', ' '));
            return url == null ? "" : url;
        }
        boolean rich = RICH_TEXT_PAGES.contains(key)
                || (key.startsWith("about_") && !key.equals("about_text") && !key.endsWith("_title"));
        return rich ? sanitizer.sanitizeRichText(value) : sanitizer.sanitizePlainText(value);
    }
}
