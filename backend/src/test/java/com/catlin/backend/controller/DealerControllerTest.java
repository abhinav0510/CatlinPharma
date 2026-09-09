package com.catlin.backend.controller;

import com.catlin.backend.dto.DealerDto;
import com.catlin.backend.exception.GlobalExceptionHandler;
import com.catlin.backend.service.DealerService;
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
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SuppressWarnings("null")
class DealerControllerTest {

    private MockMvc mockMvc;

    @Mock
    private DealerService dealerService;

    @InjectMocks
    private DealerController dealerController;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        mockMvc = MockMvcBuilders.standaloneSetup(dealerController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void testGetAllDealers() throws Exception {
        DealerDto d1 = new DealerDto();
        d1.setId(1L);
        d1.setDealerCode("DLR-1001");
        d1.setName("Apex Pharma Distributors");
        d1.setIsActive(true);

        DealerDto d2 = new DealerDto();
        d2.setId(2L);
        d2.setDealerCode("DLR-1002");
        d2.setName("Care Medical Agency");
        d2.setIsActive(true);

        when(dealerService.getAllDealers(null, null, false)).thenReturn(Arrays.asList(d1, d2));

        mockMvc.perform(get("/api/admin/dealers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].dealerCode", is("DLR-1001")))
                .andExpect(jsonPath("$[0].name", is("Apex Pharma Distributors")))
                .andExpect(jsonPath("$[1].dealerCode", is("DLR-1002")));
    }

    @Test
    void testGetDealerById_Found() throws Exception {
        DealerDto dto = new DealerDto();
        dto.setId(1L);
        dto.setDealerCode("DLR-1001");
        dto.setName("Apex Pharma");
        dto.setCity("Mumbai");

        when(dealerService.getDealerById(1L)).thenReturn(dto);

        mockMvc.perform(get("/api/admin/dealers/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.dealerCode", is("DLR-1001")))
                .andExpect(jsonPath("$.city", is("Mumbai")));
    }

    @Test
    void testGetDealerById_NotFound() throws Exception {
        when(dealerService.getDealerById(999L)).thenReturn(null);

        mockMvc.perform(get("/api/admin/dealers/999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error", is("Dealer not found")));
    }

    @Test
    void testCreateDealer_Success() throws Exception {
        DealerDto input = new DealerDto();
        input.setName("Metro Healthcare");
        input.setContactPerson("Rahul Verma");
        input.setMobileNumber("+91 9876543210");
        input.setEmail("rahul@metrohealth.com");
        input.setAddress("42 Park Avenue");
        input.setCity("Delhi");
        input.setState("Delhi");
        input.setPinCode("110001");

        DealerDto saved = new DealerDto();
        saved.setId(1L);
        saved.setDealerCode("DLR-2045");
        saved.setName("Metro Healthcare");
        saved.setContactPerson("Rahul Verma");
        saved.setMobileNumber("+91 9876543210");
        saved.setEmail("rahul@metrohealth.com");
        saved.setIsActive(true);

        when(dealerService.createDealer(any(DealerDto.class))).thenReturn(saved);

        mockMvc.perform(post("/api/admin/dealers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(input)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.dealerCode", is("DLR-2045")))
                .andExpect(jsonPath("$.name", is("Metro Healthcare")));
    }

    @Test
    void testCreateDealer_ValidationError() throws Exception {
        DealerDto input = new DealerDto();
        input.setName("");

        when(dealerService.createDealer(any(DealerDto.class)))
                .thenThrow(new IllegalArgumentException("Dealer/Business Name is required"));

        mockMvc.perform(post("/api/admin/dealers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(input)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", is("Dealer/Business Name is required")));
    }

    @Test
    void testUpdateDealer_Success() throws Exception {
        DealerDto input = new DealerDto();
        input.setName("Updated Pharma");
        input.setContactPerson("New Contact");
        input.setMobileNumber("+91 9123456780");
        input.setEmail("contact@updatedpharma.com");
        input.setAddress("123 Market Rd");
        input.setCity("Pune");
        input.setState("Maharashtra");
        input.setPinCode("411001");

        DealerDto updated = new DealerDto();
        updated.setId(1L);
        updated.setDealerCode("DLR-1001");
        updated.setName("Updated Pharma");

        when(dealerService.updateDealer(eq(1L), any(DealerDto.class))).thenReturn(updated);

        mockMvc.perform(put("/api/admin/dealers/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(input)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.name", is("Updated Pharma")));
    }

    @Test
    void testDeleteDealer_SoftDelete() throws Exception {
        doNothing().when(dealerService).softDeleteDealer(1L);

        mockMvc.perform(delete("/api/admin/dealers/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", is("Dealer removed successfully")));

        verify(dealerService, times(1)).softDeleteDealer(1L);
    }

    @Test
    void testToggleStatus() throws Exception {
        DealerDto toggled = new DealerDto();
        toggled.setId(1L);
        toggled.setIsActive(false);

        when(dealerService.toggleDealerStatus(1L)).thenReturn(toggled);

        mockMvc.perform(patch("/api/admin/dealers/1/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.isActive", is(false)));

        verify(dealerService, times(1)).toggleDealerStatus(1L);
    }

    @Test
    void testGetStats() throws Exception {
        Map<String, Object> stats = Map.of(
                "totalDealers", 10L,
                "activeDealers", 8L,
                "inactiveDealers", 2L
        );

        when(dealerService.getDealerStats()).thenReturn(stats);

        mockMvc.perform(get("/api/admin/dealers/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDealers", is(10)))
                .andExpect(jsonPath("$.activeDealers", is(8)))
                .andExpect(jsonPath("$.inactiveDealers", is(2)));
    }
}
