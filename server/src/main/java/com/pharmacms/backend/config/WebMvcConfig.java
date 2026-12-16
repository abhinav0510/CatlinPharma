package com.pharmacms.backend.config;

import com.pharmacms.backend.activity.ActivityInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Value("${file.upload-dir:uploads}")
    private String uploadDirProperty;

    private final ActivityInterceptor activity;
    private final com.pharmacms.backend.core.Modules modules;

    public WebMvcConfig(ActivityInterceptor activity, com.pharmacms.backend.core.Modules modules) {
        this.activity = activity;
        this.modules = modules;
    }

    @Override
    public void addInterceptors(@NonNull InterceptorRegistry registry) {
        registry.addInterceptor(modules).addPathPatterns("/api/**");
        registry.addInterceptor(activity).addPathPatterns("/api/**");
    }

    @Override
    public void addResourceHandlers(@NonNull ResourceHandlerRegistry registry) {
        Path uploadDir = Paths.get(uploadDirProperty).toAbsolutePath().normalize();
        String uploadPath = uploadDir.toUri().toString();
        
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(uploadPath);
    }
}
