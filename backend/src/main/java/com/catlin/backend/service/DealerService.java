package com.catlin.backend.service;

import com.catlin.backend.dto.DealerDto;

import java.util.List;
import java.util.Map;

public interface DealerService {

    List<DealerDto> getAllDealers(String search, Boolean isActive, Boolean includeDeleted);

    DealerDto getDealerById(Long id);

    DealerDto createDealer(DealerDto dealerDto);

    DealerDto updateDealer(Long id, DealerDto dealerDto);

    void softDeleteDealer(Long id);

    DealerDto toggleDealerStatus(Long id);

    Map<String, Object> getDealerStats();
}
