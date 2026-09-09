package com.catlin.backend.service;

import com.catlin.backend.dto.DealerDto;
import com.catlin.backend.entity.Dealer;
import com.catlin.backend.repository.DealerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@Transactional
public class DealerServiceImpl implements DealerService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[+]?[0-9\\s-]{7,20}$");
    private static final Pattern PIN_PATTERN = Pattern.compile("^[0-9A-Za-z\\s-]{3,10}$");

    private final DealerRepository dealerRepository;
    private final HtmlSanitizerService htmlSanitizerService;
    private final Random random = new Random();

    public DealerServiceImpl(DealerRepository dealerRepository, HtmlSanitizerService htmlSanitizerService) {
        this.dealerRepository = dealerRepository;
        this.htmlSanitizerService = htmlSanitizerService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<DealerDto> getAllDealers(String search, Boolean isActive, Boolean includeDeleted) {
        String cleanSearch = search != null ? search.trim() : null;
        if (cleanSearch != null && cleanSearch.isEmpty()) {
            cleanSearch = null;
        }

        List<Dealer> dealers;
        if (Boolean.TRUE.equals(includeDeleted)) {
            dealers = dealerRepository.findAll();
        } else if (cleanSearch != null || isActive != null) {
            dealers = dealerRepository.searchDealers(cleanSearch, isActive);
        } else {
            dealers = dealerRepository.findByIsDeletedFalseOrderByCreatedAtDesc();
        }

        return dealers.stream().map(DealerDto::fromEntity).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public DealerDto getDealerById(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("Dealer ID is required");
        }
        return dealerRepository.findById(id)
                .filter(d -> !Boolean.TRUE.equals(d.getIsDeleted()))
                .map(DealerDto::fromEntity)
                .orElse(null);
    }

    @Override
    public DealerDto createDealer(DealerDto dto) {
        validateDealerDto(dto, null);

        Dealer dealer = new Dealer();
        populateDealerEntity(dealer, dto);

        // Generate or sanitize dealer code
        String dealerCode = dto.getDealerCode();
        if (dealerCode == null || dealerCode.trim().isEmpty()) {
            dealerCode = generateUniqueDealerCode();
        } else {
            dealerCode = htmlSanitizerService.sanitizePlainText(dealerCode).trim().toUpperCase();
            if (dealerRepository.existsByDealerCodeIgnoreCase(dealerCode)) {
                throw new IllegalArgumentException("Dealer code '" + dealerCode + "' already exists");
            }
        }
        dealer.setDealerCode(dealerCode);

        Dealer saved = dealerRepository.save(dealer);
        return DealerDto.fromEntity(saved);
    }

    @Override
    public DealerDto updateDealer(Long id, DealerDto dto) {
        if (id == null) {
            throw new IllegalArgumentException("Dealer ID is required");
        }
        Dealer existing = dealerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found with id: " + id));

        if (Boolean.TRUE.equals(existing.getIsDeleted())) {
            throw new IllegalArgumentException("Cannot update a deleted dealer");
        }

        validateDealerDto(dto, id);
        populateDealerEntity(existing, dto);

        // Update dealer code if provided and changed
        if (dto.getDealerCode() != null && !dto.getDealerCode().trim().isEmpty()) {
            String cleanCode = htmlSanitizerService.sanitizePlainText(dto.getDealerCode()).trim().toUpperCase();
            if (dealerRepository.existsByDealerCodeIgnoreCaseAndIdNot(cleanCode, id)) {
                throw new IllegalArgumentException("Dealer code '" + cleanCode + "' is already in use by another dealer");
            }
            existing.setDealerCode(cleanCode);
        }

        Dealer updated = dealerRepository.save(existing);
        return DealerDto.fromEntity(updated);
    }

    @Override
    public void softDeleteDealer(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("Dealer ID is required");
        }
        Dealer dealer = dealerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found with id: " + id));

        dealer.setIsDeleted(true);
        dealer.setIsActive(false);
        dealer.setDeletedAt(LocalDateTime.now());
        dealerRepository.save(dealer);
    }

    @Override
    public DealerDto toggleDealerStatus(Long id) {
        if (id == null) {
            throw new IllegalArgumentException("Dealer ID is required");
        }
        Dealer dealer = dealerRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Dealer not found with id: " + id));

        if (Boolean.TRUE.equals(dealer.getIsDeleted())) {
            throw new IllegalArgumentException("Cannot toggle status of a deleted dealer");
        }

        dealer.setIsActive(!Boolean.TRUE.equals(dealer.getIsActive()));
        Dealer saved = dealerRepository.save(dealer);
        return DealerDto.fromEntity(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getDealerStats() {
        long total = dealerRepository.countByIsDeletedFalse();
        long active = dealerRepository.countByIsDeletedFalseAndIsActiveTrue();
        long inactive = dealerRepository.countByIsDeletedFalseAndIsActiveFalse();
        return Map.of(
                "totalDealers", total,
                "activeDealers", active,
                "inactiveDealers", inactive
        );
    }

    private void validateDealerDto(DealerDto dto, Long existingId) {
        if (dto == null) {
            throw new IllegalArgumentException("Dealer data is required");
        }

        String name = htmlSanitizerService.sanitizePlainText(dto.getName());
        if (name == null || name.trim().isEmpty()) {
            throw new IllegalArgumentException("Dealer/Business Name is required");
        }

        String contactPerson = htmlSanitizerService.sanitizePlainText(dto.getContactPerson());
        if (contactPerson == null || contactPerson.trim().isEmpty()) {
            throw new IllegalArgumentException("Contact Person Name is required");
        }

        String mobile = htmlSanitizerService.sanitizePlainText(dto.getMobileNumber());
        if (mobile == null || mobile.trim().isEmpty()) {
            throw new IllegalArgumentException("Mobile Number is required");
        }
        if (!PHONE_PATTERN.matcher(mobile.trim()).matches()) {
            throw new IllegalArgumentException("Invalid mobile number format");
        }

        if (existingId == null) {
            if (dealerRepository.existsByMobileNumberAndIsDeletedFalse(mobile.trim())) {
                throw new IllegalArgumentException("Mobile number '" + mobile.trim() + "' is already registered to an active dealer");
            }
        } else {
            if (dealerRepository.existsByMobileNumberAndIsDeletedFalseAndIdNot(mobile.trim(), existingId)) {
                throw new IllegalArgumentException("Mobile number '" + mobile.trim() + "' is already registered to another dealer");
            }
        }

        String email = htmlSanitizerService.sanitizePlainText(dto.getEmail());
        if (email == null || email.trim().isEmpty()) {
            throw new IllegalArgumentException("Email Address is required");
        }
        if (!EMAIL_PATTERN.matcher(email.trim()).matches()) {
            throw new IllegalArgumentException("Invalid email address format");
        }

        if (existingId == null) {
            if (dealerRepository.existsByEmailIgnoreCaseAndIsDeletedFalse(email.trim())) {
                throw new IllegalArgumentException("Email address '" + email.trim() + "' is already registered to an active dealer");
            }
        } else {
            if (dealerRepository.existsByEmailIgnoreCaseAndIsDeletedFalseAndIdNot(email.trim(), existingId)) {
                throw new IllegalArgumentException("Email address '" + email.trim() + "' is already registered to another dealer");
            }
        }

        String address = htmlSanitizerService.sanitizePlainText(dto.getAddress());
        if (address == null || address.trim().isEmpty()) {
            throw new IllegalArgumentException("Address is required");
        }

        String city = htmlSanitizerService.sanitizePlainText(dto.getCity());
        if (city == null || city.trim().isEmpty()) {
            throw new IllegalArgumentException("City is required");
        }

        String state = htmlSanitizerService.sanitizePlainText(dto.getState());
        if (state == null || state.trim().isEmpty()) {
            throw new IllegalArgumentException("State is required");
        }

        String pinCode = htmlSanitizerService.sanitizePlainText(dto.getPinCode());
        if (pinCode == null || pinCode.trim().isEmpty()) {
            throw new IllegalArgumentException("PIN Code is required");
        }
        if (!PIN_PATTERN.matcher(pinCode.trim()).matches()) {
            throw new IllegalArgumentException("Invalid PIN Code format");
        }
    }

    private void populateDealerEntity(Dealer entity, DealerDto dto) {
        entity.setName(htmlSanitizerService.sanitizePlainText(dto.getName()).trim());
        entity.setContactPerson(htmlSanitizerService.sanitizePlainText(dto.getContactPerson()).trim());
        entity.setMobileNumber(htmlSanitizerService.sanitizePlainText(dto.getMobileNumber()).trim());
        entity.setEmail(htmlSanitizerService.sanitizePlainText(dto.getEmail()).trim().toLowerCase());
        entity.setAddress(htmlSanitizerService.sanitizePlainText(dto.getAddress()).trim());
        entity.setCity(htmlSanitizerService.sanitizePlainText(dto.getCity()).trim());
        entity.setState(htmlSanitizerService.sanitizePlainText(dto.getState()).trim());
        entity.setPinCode(htmlSanitizerService.sanitizePlainText(dto.getPinCode()).trim());

        if (dto.getIsActive() != null) {
            entity.setIsActive(dto.getIsActive());
        } else if (entity.getIsActive() == null) {
            entity.setIsActive(true);
        }
    }

    private String generateUniqueDealerCode() {
        for (int attempt = 0; attempt < 50; attempt++) {
            int num = 1000 + random.nextInt(9000);
            String candidate = "DLR-" + num;
            if (!dealerRepository.existsByDealerCodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
        return "DLR-" + System.currentTimeMillis();
    }
}
