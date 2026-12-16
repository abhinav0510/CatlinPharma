package com.pharmacms.backend.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class HtmlSanitizerServiceTest {
    private final HtmlSanitizerService sanitizer = new HtmlSanitizerService();

    @Test
    void plainTextKeepsSymbolsAndDropsTags() {
        assertEquals("R&D, store < 30°C", sanitizer.sanitizePlainText("<b>R&D</b>, store < 30°C"));
    }

    @Test
    void richTextKeepsLibraryImagesAndAlignmentButNotScripts() {
        String html = sanitizer.sanitizeRichText(
                "<p style=\"text-align: center\">Hi</p><img src=\"/uploads/a.png\" onerror=\"x()\"><script>x()</script><a href=\"javascript:x()\">l</a>");
        assertTrue(html.contains("/uploads/a.png"));
        assertTrue(html.contains("rt-center"));
        assertFalse(html.contains("script"));
        assertFalse(html.contains("onerror"));
    }

    @Test
    void linksMustBeSitePathsOrHttp() {
        assertEquals("https://x.com/a?b=1&c=2", sanitizer.sanitizeUrl("https://x.com/a?b=1&c=2", "Link"));
        assertThrows(IllegalArgumentException.class, () -> sanitizer.sanitizeUrl("javascript:alert(1)", "Link"));
        assertThrows(IllegalArgumentException.class, () -> sanitizer.sanitizeUrl("//evil.example", "Link"));
    }
}
