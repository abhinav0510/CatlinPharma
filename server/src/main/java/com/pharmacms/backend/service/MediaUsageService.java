package com.pharmacms.backend.service;

import com.pharmacms.backend.repository.*;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/** Finds where an uploaded file is used, so deleting it cannot leave broken images or brochure links behind. */
@Service
public class MediaUsageService {
    private final ProductRepository products;
    private final CategoryRepository categories;
    private final BlogRepository blogs;
    private final GalleryPostRepository gallery;
    private final SettingRepository settings;

    public MediaUsageService(ProductRepository products, CategoryRepository categories, BlogRepository blogs,
                             GalleryPostRepository gallery, SettingRepository settings) {
        this.products = products;
        this.categories = categories;
        this.blogs = blogs;
        this.gallery = gallery;
        this.settings = settings;
    }

    public List<String> findUsages(String url) {
        List<String> usages = new ArrayList<>();
        products.findByImageUrlOrBrochureUrl(url, url).forEach(p -> usages.add("product \"" + p.getName() + "\""));
        categories.findByIcon(url).forEach(c -> usages.add("category \"" + c.getName() + "\""));
        blogs.findByImageUrlOrContentContaining(url, url).forEach(b -> usages.add("blog \"" + b.getTitle() + "\""));
        gallery.findByImageUrlsContainingOrDescriptionContaining(url, url).forEach(g -> usages.add("gallery post \"" + g.getTitle() + "\""));
        settings.findByValueContaining(url).forEach(s -> usages.add("Settings (" + s.getKey().replace('_', ' ') + ")"));
        return usages;
    }
}
