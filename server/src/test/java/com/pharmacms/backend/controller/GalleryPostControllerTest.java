package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.GalleryPost;
import com.pharmacms.backend.repository.GalleryPostRepository;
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
class GalleryPostControllerTest {

    private MockMvc mockMvc;

    @Mock
    private GalleryPostRepository galleryPostRepository;

    @org.mockito.Spy
    private com.pharmacms.backend.service.HtmlSanitizerService htmlSanitizerService = new com.pharmacms.backend.service.HtmlSanitizerService();

    @InjectMocks
    private GalleryPostController galleryPostController;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        mockMvc = MockMvcBuilders.standaloneSetup(galleryPostController).build();
    }

    @Test
    void testGetActiveGalleryPosts() throws Exception {
        GalleryPost post1 = new GalleryPost();
        post1.setId(1L);
        post1.setTitle("Lab 1");
        post1.setIsActive(true);

        GalleryPost post2 = new GalleryPost();
        post2.setId(2L);
        post2.setTitle("Lab 2");
        post2.setIsActive(true);

        when(galleryPostRepository.findByIsActiveTrueOrderByCreatedAtDesc()).thenReturn(Arrays.asList(post1, post2));

        mockMvc.perform(get("/api/gallery"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].title", is("Lab 1")))
                .andExpect(jsonPath("$[1].title", is("Lab 2")));
    }

    @Test
    void testGetAllGalleryPostsForAdmin() throws Exception {
        GalleryPost post1 = new GalleryPost();
        post1.setId(1L);
        post1.setTitle("Draft Lab");
        post1.setIsActive(false);

        when(galleryPostRepository.findAllByOrderByCreatedAtDesc()).thenReturn(Arrays.asList(post1));

        mockMvc.perform(get("/api/gallery/admin"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title", is("Draft Lab")));
    }

    @Test
    void testGetGalleryPostById() throws Exception {
        GalleryPost post = new GalleryPost();
        post.setId(1L);
        post.setTitle("Pharma Lab");

        when(galleryPostRepository.findById(1L)).thenReturn(Optional.of(post));

        mockMvc.perform(get("/api/gallery/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Pharma Lab")));
    }

    @Test
    void testGetGalleryPostByIdNotFound() throws Exception {
        when(galleryPostRepository.findById(99L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/gallery/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    void testCreateGalleryPost() throws Exception {
        GalleryPost post = new GalleryPost();
        post.setTitle("New Tech");
        post.setDescription("description");
        post.setImageUrls("url1,url2");

        GalleryPost saved = new GalleryPost();
        saved.setId(10L);
        saved.setTitle("New Tech");
        saved.setImageUrls("url1,url2");

        when(galleryPostRepository.save(any(GalleryPost.class))).thenReturn(saved);

        mockMvc.perform(post("/api/gallery")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(post)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(10)))
                .andExpect(jsonPath("$.title", is("New Tech")))
                .andExpect(jsonPath("$.imageUrls", is("url1,url2")));
    }

    @Test
    void testUpdateGalleryPost() throws Exception {
        GalleryPost existing = new GalleryPost();
        existing.setId(1L);
        existing.setTitle("Old Title");

        GalleryPost details = new GalleryPost();
        details.setTitle("Updated Title");
        details.setDescription("new desc");
        details.setImageUrls("url1");
        details.setIsActive(true);

        when(galleryPostRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(galleryPostRepository.save(any(GalleryPost.class))).thenAnswer(invocation -> invocation.getArgument(0));

        mockMvc.perform(put("/api/gallery/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(details)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title", is("Updated Title")))
                .andExpect(jsonPath("$.imageUrls", is("url1")));
    }

    @Test
    void testDeleteGalleryPost() throws Exception {
        GalleryPost post = new GalleryPost();
        post.setId(1L);

        when(galleryPostRepository.findById(1L)).thenReturn(Optional.of(post));
        doNothing().when(galleryPostRepository).delete(post);

        mockMvc.perform(delete("/api/gallery/1"))
                .andExpect(status().isOk());

        verify(galleryPostRepository, times(1)).delete(post);
    }
}
