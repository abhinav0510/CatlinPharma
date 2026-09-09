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
        List<Setting> defaultSettings = Arrays.asList(
                new Setting("site_name", "Catlin Pharmaceuticals"),
                new Setting("contact_email", "admin@catlinpharmaceuticals.com"),
                new Setting("contact_phone", "+91 99999 99999"),
                new Setting("office_address", "Vikas Puri, New Delhi, India"),
                new Setting("about_text", "At Catlin, we believe that health is the foundation of a vibrant life."),
                new Setting("about_company_details", "Founded in 2017 by a team of highly committed and experienced professionals, Catlin Pharmaceuticals Pvt. Ltd. was established with a clear vision—to make a meaningful difference in patients' lives by delivering high-quality, affordable, and trusted pharmaceutical solutions."),
                new Setting("about_mission", "To improve lives through innovative, affordable, and reliable healthcare solutions. We are driven by the belief that \"Where there's a will, there's a way.\""),
                new Setting("about_vision", "To be the world's leading pharmaceutical company dedicated to humanity's quest for longer, healthier and happier lives through innovative medicines providing compelling patient benefits, differentiated clinical performance, and economic value."),
                new Setting("about_what_we_do", "Our diverse portfolio covers OTC and prescription medicines in key therapeutic areas including Oncology, Gastroenterology, Antidiabetic, Antibiotics, Cardiovascular, Pain Management, and Gynaecology, among others."),
                new Setting("about_commitment", "Supported by world-class manufacturing facilities, advanced technology, stringent quality standards, and robust regulatory compliance, we ensure medicines that healthcare professionals and patients can rely on."),
                new Setting("about_rnd", "Our R&D capabilities span the entire product development lifecycle—from dossier development and chemical synthesis to formulation development, analytical studies, and stability testing."),
                new Setting("about_values", "We believe that our employees make the difference between a good and a great company. We encourage inventiveness, imagination, improvisation, and teamwork."),
                new Setting("stat_years", "20+"),
                new Setting("stat_products", "300+"),
                new Setting("stat_countries", "25+"),
                new Setting("stat_commitment", "100%"),
                new Setting("about_feature_1_title", "Quality Assured"),
                new Setting("about_feature_1_desc", "All our products are manufactured under strict quality standards."),
                new Setting("about_feature_2_title", "Scientifically Formulated"),
                new Setting("about_feature_2_desc", "Evidence-based formulations for effective and safe results."),
                new Setting("about_feature_3_title", "Advanced Manufacturing"),
                new Setting("about_feature_3_desc", "State-of-the-art facilities and cutting-edge technology."),
                new Setting("about_feature_4_title", "Better Health Outcomes"),
                new Setting("about_feature_4_desc", "Committed to delivering products that improve and save lives."),
                new Setting("facebook_url", "https://facebook.com"),
                new Setting("twitter_url", "https://twitter.com"),
                new Setting("linkedin_url", "https://linkedin.com")
        );

        boolean addedNew = false;
        for (Setting setting : defaultSettings) {
            if (!settingRepository.existsById(setting.getKey())) {
                settingRepository.save(setting);
                addedNew = true;
            }
        }
        if (addedNew) {
            System.out.println("Initialized missing default settings.");
        }
    }
}
