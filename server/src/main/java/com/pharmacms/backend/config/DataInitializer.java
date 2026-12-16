package com.pharmacms.backend.config;

import com.pharmacms.backend.entity.Category;
import com.pharmacms.backend.entity.Role;
import com.pharmacms.backend.repository.CategoryRepository;
import com.pharmacms.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {
    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    public DataInitializer(UserRepository userRepository, CategoryRepository categoryRepository) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
    }

    @Override
    @SuppressWarnings("null")
    public void run(String... args) {
        if (!userRepository.existsByRole(Role.ROLE_SUPER_ADMIN)) {
            logger.warn("There is no super admin yet. Create one with scripts/create-super-admin (.ps1 or .sh).");
        }

        if (categoryRepository.count() == 0) {
            categoryRepository.saveAll(List.of(
                    createCategory("Tablets", "tablets"),
                    createCategory("Capsules", "capsules"),
                    createCategory("Injectables", "injectables"),
                    createCategory("Syrups", "syrups")));
            logger.info("Default categories seeded.");
        } else {
            // Fill in missing slugs only. A slug chosen by an admin is a public URL and must survive a restart.
            for (Category c : categoryRepository.findAll()) {
                if (c.getName() != null && (c.getSlug() == null || c.getSlug().isBlank())) {
                    c.setSlug(c.getName().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", ""));
                    categoryRepository.save(c);
                }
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
