package com.pharmacms.backend.controller;

import com.pharmacms.backend.entity.Inquiry;
import com.pharmacms.backend.exception.GlobalExceptionHandler;
import com.pharmacms.backend.repository.InquiryRepository;
import com.pharmacms.backend.security.RateLimiter;
import com.pharmacms.backend.service.HtmlSanitizerService;
import com.pharmacms.backend.service.InquiryNotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class InquiryControllerTest {
    private final InquiryRepository repository = mock(InquiryRepository.class);
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        when(repository.save(any())).thenAnswer(call -> {
            Inquiry saved = call.getArgument(0);
            if (saved.getId() == null) saved.setId(100L);
            return saved;
        });
        mvc = MockMvcBuilders.standaloneSetup(new InquiryController(repository, new HtmlSanitizerService(),
                mock(InquiryNotificationService.class), new RateLimiter()))
                .setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private org.springframework.test.web.servlet.ResultActions send(String json) throws Exception {
        return mvc.perform(post("/api/inquiries").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void visitorCannotAddressAnExistingInquiry() throws Exception {
        send("{\"id\":7,\"read\":true,\"status\":\"CLOSED\",\"type\":\"CONTACT\",\"name\":\"A\",\"email\":\"a@b.com\",\"message\":\"m\",\"consent\":true}")
                .andExpect(status().isOk());
        ArgumentCaptor<Inquiry> saved = ArgumentCaptor.forClass(Inquiry.class);
        verify(repository).save(saved.capture());
        assertEquals(100L, saved.getValue().getId());
        assertEquals("NEW", saved.getValue().getStatus());
        assertFalse(saved.getValue().isRead());
        assertNotNull(saved.getValue().getConsentAt());
    }

    @Test
    void consentIsRequired() throws Exception {
        send("{\"type\":\"CONTACT\",\"name\":\"A\",\"email\":\"a@b.com\",\"message\":\"m\"}").andExpect(status().isBadRequest());
        verify(repository, never()).save(any());
    }

    @Test
    void openSafetyReportCannotBeDeleted() throws Exception {
        Inquiry report = new Inquiry();
        report.setType("ADVERSE_EVENT");
        when(repository.findById(1L)).thenReturn(Optional.of(report));
        mvc.perform(delete("/api/inquiries/1")).andExpect(status().isConflict());
        report.setStatus("CLOSED");
        mvc.perform(delete("/api/inquiries/1")).andExpect(status().isOk());
    }
}
