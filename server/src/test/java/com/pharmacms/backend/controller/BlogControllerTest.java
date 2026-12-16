package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Blog;
import com.pharmacms.backend.repository.BlogRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Arrays;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SuppressWarnings("null")
class BlogControllerTest {

    private MockMvc mockMvc;

    @Mock
    private BlogRepository blogRepository;

    @org.mockito.Spy
    private com.pharmacms.backend.service.HtmlSanitizerService htmlSanitizerService = new com.pharmacms.backend.service.HtmlSanitizerService();

    @InjectMocks
    private BlogController blogController;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        mockMvc = MockMvcBuilders.standaloneSetup(blogController).build();
    }

    @Test
    void testGetActiveBlogs() throws Exception {
        Blog blog1 = new Blog();
        blog1.setId(1L);
        blog1.setTitle("Title 1");
        blog1.setIsActive(true);

        Blog blog2 = new Blog();
        blog2.setId(2L);
        blog2.setTitle("Title 2");
        blog2.setIsActive(true);

        when(blogRepository.findByIsActiveTrueOrderByCreatedAtDesc()).thenReturn(Arrays.asList(blog1, blog2));

        mockMvc.perform(get("/api/blogs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title", is("Title 1")))
                .andExpect(jsonPath("$[1].title", is("Title 2")));
    }

    @Test
    void testGetBlogBySlug() throws Exception {
        Blog blog = new Blog();
        blog.setId(1L);
        blog.setTitle("Title");
        blog.setSlug("test-title");

        when(blogRepository.findBySlug("test-title")).thenReturn(Optional.of(blog));

        mockMvc.perform(get("/api/blogs/slug/test-title"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Title")))
                .andExpect(jsonPath("$.slug", is("test-title")));
    }

    @Test
    void testGetBlogBySlugNotFound() throws Exception {
        when(blogRepository.findBySlug("unknown")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/blogs/slug/unknown"))
                .andExpect(status().isNotFound());
    }

    @Test
    void testCreateBlogWithGeneratedSlug() throws Exception {
        Blog blog = new Blog();
        blog.setTitle("Pharma Innovation 2026!");
        blog.setShortDescription("desc");
        blog.setContent("content");

        Blog savedBlog = new Blog();
        savedBlog.setId(1L);
        savedBlog.setTitle("Pharma Innovation 2026!");
        savedBlog.setSlug("pharma-innovation-2026");

        when(blogRepository.findBySlug("pharma-innovation-2026")).thenReturn(Optional.empty());
        when(blogRepository.save(any(Blog.class))).thenReturn(savedBlog);

        mockMvc.perform(post("/api/blogs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(blog)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.slug", is("pharma-innovation-2026")));
    }

    @Test
    void testUpdateBlog() throws Exception {
        Blog existingBlog = new Blog();
        existingBlog.setId(1L);
        existingBlog.setTitle("Old Title");
        existingBlog.setSlug("old-title");

        Blog updatedDetails = new Blog();
        updatedDetails.setTitle("New Title!");
        updatedDetails.setShortDescription("new desc");
        updatedDetails.setContent("new content");
        updatedDetails.setIsActive(true);

        when(blogRepository.findById(1L)).thenReturn(Optional.of(existingBlog));
        when(blogRepository.findBySlug("new-title")).thenReturn(Optional.empty());
        when(blogRepository.save(any(Blog.class))).thenAnswer(invocation -> invocation.getArgument(0));

        mockMvc.perform(put("/api/blogs/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatedDetails)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("New Title!")))
                .andExpect(jsonPath("$.slug", is("new-title")));
    }

    @Test
    void testDeleteBlog() throws Exception {
        Blog blog = new Blog();
        blog.setId(1L);

        when(blogRepository.findById(1L)).thenReturn(Optional.of(blog));
        doNothing().when(blogRepository).delete(blog);

        mockMvc.perform(delete("/api/blogs/1"))
                .andExpect(status().isOk());

        verify(blogRepository, times(1)).delete(blog);
    }
}
