package com.pharmacms.backend.controller;

import com.pharmacms.backend.billing.StockService;
import com.pharmacms.backend.repository.*;
import com.pharmacms.backend.security.StaffAccess;
import com.pharmacms.backend.service.InquiryNotificationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final InquiryRepository inquiryRepository;
    private final DealerRepository dealerRepository;
    private final InquiryNotificationService notifications;
    private final StockService stock;
    private final com.pharmacms.backend.core.Sql sql;

    public DashboardController(ProductRepository productRepository, CategoryRepository categoryRepository,
                               InquiryRepository inquiryRepository, DealerRepository dealerRepository,
                               InquiryNotificationService notifications, StockService stock, com.pharmacms.backend.core.Sql sql) {
        this.sql = sql;
        this.stock = stock;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.inquiryRepository = inquiryRepository;
        this.dealerRepository = dealerRepository;
        this.notifications = notifications;
    }

    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalProducts", productRepository.count());
        stats.put("activeProducts", productRepository.countByIsActiveTrue());
        stats.put("totalCategories", categoryRepository.count());
        stats.put("dealers", dealerRepository.count());
        stats.put("pendingInquiries", inquiryRepository.countByIsReadFalse());
        stats.put("openSafetyReports", inquiryRepository.countByTypeAndStatusNot("ADVERSE_EVENT", "CLOSED"));
        if (StaffAccess.isAdmin() || StaffAccess.isBilling()) {
            stats.put("stock", stock.summary());
        }
        if (StaffAccess.isAdmin()) {
            stats.put("recentInquiries", inquiryRepository.findTop5ByTypeNotOrderByCreatedAtDesc("NEWSLETTER"));
            stats.put("emailAlertsConfigured", notifications.isConfigured());
            sql.find("SELECT finished_at, offsite, finished_at < LOCALTIMESTAMP - INTERVAL '2 days' AS old FROM backup_log ORDER BY id DESC LIMIT 1").ifPresent(b -> stats.put("backup", b));
        }
        return stats;
    }
}
