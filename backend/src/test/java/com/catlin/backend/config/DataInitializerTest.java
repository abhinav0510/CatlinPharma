package com.catlin.backend.config;

import com.catlin.backend.entity.Category;
import com.catlin.backend.entity.Role;
import com.catlin.backend.entity.User;
import com.catlin.backend.repository.CategoryRepository;
import com.catlin.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SuppressWarnings("null")
public class DataInitializerTest {

    private UserRepository userRepository;
    private CategoryRepository categoryRepository;
    private PasswordEncoder passwordEncoder;
    private DataInitializer dataInitializer;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        categoryRepository = mock(CategoryRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
        
        dataInitializer = new DataInitializer(userRepository, categoryRepository, passwordEncoder);
    }

    private void setCredentials(String email, String password) throws Exception {
        java.lang.reflect.Field emailField = DataInitializer.class.getDeclaredField("adminEmail");
        emailField.setAccessible(true);
        emailField.set(dataInitializer, email);

        java.lang.reflect.Field passwordField = DataInitializer.class.getDeclaredField("adminPassword");
        passwordField.setAccessible(true);
        passwordField.set(dataInitializer, password);
    }

    @Test
    void testAdminCreatedWhenCredentialsSupplied() throws Exception {
        setCredentials("admin@test.com", "securePass");
        when(userRepository.existsByEmail("admin@test.com")).thenReturn(false);
        when(passwordEncoder.encode("securePass")).thenReturn("encodedSecurePass");
        when(categoryRepository.count()).thenReturn(1L); // Skip category logic

        dataInitializer.run();

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(1)).save(userCaptor.capture());
        
        User savedUser = userCaptor.getValue();
        assertEquals("admin@test.com", savedUser.getEmail());
        assertEquals("encodedSecurePass", savedUser.getPassword());
        assertEquals(Role.ROLE_ADMIN, savedUser.getRole());
        assertNotEquals("securePass", savedUser.getPassword());
    }

    @Test
    void testAdminNotCreatedWhenEmailMissing() throws Exception {
        setCredentials(null, "securePass");
        when(categoryRepository.count()).thenReturn(1L);

        dataInitializer.run();

        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository, never()).save(any());
    }

    @Test
    void testAdminNotCreatedWhenPasswordMissing() throws Exception {
        setCredentials("admin@test.com", "");
        when(categoryRepository.count()).thenReturn(1L);

        dataInitializer.run();

        verify(userRepository, never()).existsByEmail(any());
        verify(userRepository, never()).save(any());
    }

    @Test
    void testAdminNotRecreatedIfAlreadyExists() throws Exception {
        setCredentials("admin@test.com", "securePass");
        when(userRepository.existsByEmail("admin@test.com")).thenReturn(true);
        when(categoryRepository.count()).thenReturn(1L);

        dataInitializer.run();

        verify(userRepository, times(1)).existsByEmail("admin@test.com");
        verify(userRepository, never()).save(any());
    }

    @Test
    void testCategoriesCreatedWhenNoneExist() throws Exception {
        setCredentials(null, null); // Skip admin creation
        when(categoryRepository.count()).thenReturn(0L);

        dataInitializer.run();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Category>> listCaptor = ArgumentCaptor.forClass(List.class);
        verify(categoryRepository, times(1)).saveAll(listCaptor.capture());

        List<Category> savedCategories = listCaptor.getValue();
        assertEquals(4, savedCategories.size());
        assertEquals("Tablets", savedCategories.get(0).getName());
    }
}
