package com.pharmacms.backend.service;

import com.pharmacms.backend.entity.Inquiry;
import com.pharmacms.backend.entity.Setting;
import com.pharmacms.backend.repository.SettingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/** E-mails the company when a visitor submits a form. The inquiry is already saved, so a mail failure loses nothing. */
@Service
public class InquiryNotificationService {
    private static final Logger logger = LoggerFactory.getLogger(InquiryNotificationService.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final SettingRepository settings;

    @Value("${spring.mail.host:}")
    private String host;
    @Value("${app.mail.from:}")
    private String from;
    @Value("${app.notify.email:}")
    private String notifyEmail;

    public InquiryNotificationService(ObjectProvider<JavaMailSender> mailSender, SettingRepository settings) {
        this.mailSender = mailSender;
        this.settings = settings;
    }

    public boolean isConfigured() {
        return !host.isBlank() && !from.isBlank() && !recipient().isBlank();
    }

    @Async
    public void inquiryReceived(Inquiry inquiry) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null || "NEWSLETTER".equals(inquiry.getType()) || !isConfigured()) {
            return;
        }
        boolean safety = "ADVERSE_EVENT".equals(inquiry.getType());
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(from);
        mail.setTo(recipient());
        mail.setReplyTo(inquiry.getEmail());
        mail.setSubject((safety ? "URGENT - possible side effect reported" : "New website inquiry")
                + " (#" + inquiry.getId() + "): " + text(inquiry.getSubject()).replaceAll("[\\r\\n]+", " "));
        mail.setText("""
                Type: %s
                Name: %s
                E-mail: %s
                Phone: %s
                Subject: %s
                Details: %s

                %s

                Open Admin > Inquiries to follow up.
                """.formatted(inquiry.getType(), text(inquiry.getName()), text(inquiry.getEmail()), text(inquiry.getPhone()),
                text(inquiry.getSubject()), text(inquiry.getAdditionalInfo()), text(inquiry.getMessage())));
        try {
            sender.send(mail);
        } catch (Exception e) {
            logger.error("Could not e-mail inquiry #{} (it is saved and visible in the admin inbox): {}", inquiry.getId(), e.getMessage());
        }
    }

    private String recipient() {
        return !notifyEmail.isBlank() ? notifyEmail
                : settings.findById("contact_email").map(Setting::getValue).orElse("").trim();
    }

    private static String text(String value) { return value == null ? "-" : value; }
}
