package com.catlin.backend.config;

import com.catlin.backend.entity.Setting;
import com.catlin.backend.repository.SettingRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

@Component
public class SettingsInitializer implements CommandLineRunner {

    private final SettingRepository settingRepository;

    public SettingsInitializer(SettingRepository settingRepository) {
        this.settingRepository = settingRepository;
    }

    @Override
    @SuppressWarnings("null")
    public void run(String... args) throws Exception {
        if (settingRepository.count() == 0) {
            List<Setting> defaultSettings = Arrays.asList(
                    new Setting("site_name", "Catlin Pharmaceuticals"),
                    new Setting("contact_email", "admin@catlinpharmaceuticals.com"),
                    new Setting("contact_phone", "+91 99999 99999"),
                    new Setting("office_address", "Vikas Puri, New Delhi, India"),
                    new Setting("about_text", "At Catlin, we believe that health is the foundation of a vibrant life."),
                    new Setting("facebook_url", "https://facebook.com"),
                    new Setting("twitter_url", "https://twitter.com"),
                    new Setting("linkedin_url", "https://linkedin.com")
            );
            settingRepository.saveAll(defaultSettings);
            System.out.println("Default global settings initialized.");
        }
    }
}
