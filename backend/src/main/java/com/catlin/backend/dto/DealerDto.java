package com.catlin.backend.dto;

import com.catlin.backend.entity.Dealer;
import java.time.LocalDateTime;

public class DealerDto {

    private Long id;
    private String dealerCode;
    private String name;
    private String contactPerson;
    private String mobileNumber;
    private String email;
    private String address;
    private String city;
    private String state;
    private String pinCode;
    private Boolean isActive;
    private Boolean isDeleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;

    public DealerDto() {}

    public static DealerDto fromEntity(Dealer dealer) {
        if (dealer == null) return null;
        DealerDto dto = new DealerDto();
        dto.setId(dealer.getId());
        dto.setDealerCode(dealer.getDealerCode());
        dto.setName(dealer.getName());
        dto.setContactPerson(dealer.getContactPerson());
        dto.setMobileNumber(dealer.getMobileNumber());
        dto.setEmail(dealer.getEmail());
        dto.setAddress(dealer.getAddress());
        dto.setCity(dealer.getCity());
        dto.setState(dealer.getState());
        dto.setPinCode(dealer.getPinCode());
        dto.setIsActive(dealer.getIsActive());
        dto.setIsDeleted(dealer.getIsDeleted());
        dto.setCreatedAt(dealer.getCreatedAt());
        dto.setUpdatedAt(dealer.getUpdatedAt());
        dto.setDeletedAt(dealer.getDeletedAt());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getDealerCode() {
        return dealerCode;
    }

    public void setDealerCode(String dealerCode) {
        this.dealerCode = dealerCode;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getContactPerson() {
        return contactPerson;
    }

    public void setContactPerson(String contactPerson) {
        this.contactPerson = contactPerson;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }

    public String getPinCode() {
        return pinCode;
    }

    public void setPinCode(String pinCode) {
        this.pinCode = pinCode;
    }

    public Boolean getIsActive() {
        return isActive;
    }

    public void setIsActive(Boolean isActive) {
        this.isActive = isActive;
    }

    public Boolean getIsDeleted() {
        return isDeleted;
    }

    public void setIsDeleted(Boolean isDeleted) {
        this.isDeleted = isDeleted;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public LocalDateTime getDeletedAt() {
        return deletedAt;
    }

    public void setDeletedAt(LocalDateTime deletedAt) {
        this.deletedAt = deletedAt;
    }
}
