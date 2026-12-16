package com.pharmacms.backend.config;

import com.pharmacms.backend.entity.Category;
import com.pharmacms.backend.repository.CategoryRepository;
import com.pharmacms.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SuppressWarnings("null")
class DataInitializerTest {
    private final UserRepository users = mock(UserRepository.class);
    private final CategoryRepository categories = mock(CategoryRepository.class);
    private final DataInitializer initializer = new DataInitializer(users, categories);

    @Test
    void neverCreatesAnAccount() {
        when(categories.count()).thenReturn(1L);
        initializer.run();
        verify(users, never()).save(any());
    }

    @Test
    void categoriesCreatedWhenNoneExist() {
        when(categories.count()).thenReturn(0L);
        initializer.run();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Category>> saved = ArgumentCaptor.forClass(List.class);
        verify(categories).saveAll(saved.capture());
        assertEquals(List.of("Tablets", "Capsules", "Injectables", "Syrups"), saved.getValue().stream().map(Category::getName).toList());
    }
}
