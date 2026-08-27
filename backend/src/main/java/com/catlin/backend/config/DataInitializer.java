package com.catlin.backend.config;

import com.catlin.backend.entity.Role;
import com.catlin.backend.entity.User;
import com.catlin.backend.entity.Category;
import com.catlin.backend.repository.CategoryRepository;
import com.catlin.backend.repository.UserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_EMAIL:}")
    private String adminEmail;

    @Value("${ADMIN_PASSWORD:}")
    private String adminPassword;

    public DataInitializer(UserRepository userRepository, CategoryRepository categoryRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @SuppressWarnings("null")
    public void run(String... args) throws Exception {
        if (adminEmail == null || adminEmail.trim().isEmpty() || adminPassword == null || adminPassword.trim().isEmpty()) {
            logger.warn("ADMIN_EMAIL or ADMIN_PASSWORD is not configured. Skipping default admin user creation.");
        } else if (!userRepository.existsByEmail(adminEmail)) {
            User admin = new User();
            admin.setName("Super Admin");
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ROLE_ADMIN);
            userRepository.save(admin);
            logger.info("Admin user created for email: {}", adminEmail);
        } else {
            logger.info("Admin user already exists for email: {}", adminEmail);
        }

        if (categoryRepository.count() == 0) {
            java.util.List<Category> defaults = java.util.Arrays.asList(
                createCategory("Tablets", "tablets"),
                createCategory("Capsules", "capsules"),
                createCategory("Injectables", "injectables"),
                createCategory("Syrups", "syrups")
            );
            categoryRepository.saveAll(defaults);
            logger.info("Default categories seeded.");
        } else {
            // Self-healing check: normalize any corrupted or random test slugs (e.g. "dcedc")
            java.util.List<Category> allCats = categoryRepository.findAll();
            boolean updated = false;
            for (Category c : allCats) {
                if (c.getName() != null) {
                    String expectedSlug = c.getName().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
                    if (c.getSlug() == null || c.getSlug().trim().isEmpty() || "dcedc".equals(c.getSlug()) || !c.getSlug().equals(expectedSlug)) {
                        c.setSlug(expectedSlug);
                        updated = true;
                    }
                }
            }
            if (updated) {
                categoryRepository.saveAll(allCats);
                logger.info("Category slugs normalized successfully.");
            }
        }
    }

    private Category createCategory(String name, String slug) {
        Category c = new Category();
        c.setName(name);
        c.setSlug(slug);
        return c;
    }
}
