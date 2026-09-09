package com.catlin.backend.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.safety.Safelist;
import org.springframework.stereotype.Service;

@Service
public class HtmlSanitizerService {

    private final Safelist richTextSafelist;

    public HtmlSanitizerService() {
        this.richTextSafelist = new Safelist()
                .addTags(
                        "p", "br", "strong", "em", "b", "i", "u",
                        "ul", "ol", "li", "h1", "h2", "h3", "h4",
                        "blockquote", "a", "img", "span", "div"
                )
                .addAttributes("a", "href", "target", "title", "class")
                .addProtocols("a", "href", "http", "https", "mailto")
                .addAttributes("img", "src", "alt", "title", "class")
                .addProtocols("img", "src", "http", "https")
                .addAttributes("span", "class")
                .addAttributes("div", "class");
    }

    /**
     * Sanitizes rich text HTML fields (e.g. blog content, gallery descriptions).
     * Preserves formatting tags while stripping scripts, event handlers, styles, and dangerous protocols.
     */
    public String sanitizeRichText(String html) {
        if (html == null) {
            return null;
        }
        String trimmed = html.trim();
        if (trimmed.isEmpty()) {
            return "";
        }

        // Clean using custom Safelist
        String cleanHtml = Jsoup.clean(trimmed, "", richTextSafelist, new Document.OutputSettings().prettyPrint(false));

        // Parse cleaned HTML to enforce security post-processing (e.g. rel="noopener noreferrer" on target="_blank" links)
        Document doc = Jsoup.parseBodyFragment(cleanHtml);

        // Process link tags
        for (Element a : doc.select("a")) {
            String href = a.attr("href").trim();
            // Remove dangerous data: or javascript: links if missed
            if (href.toLowerCase().startsWith("javascript:") || href.toLowerCase().startsWith("vbscript:") || href.toLowerCase().startsWith("data:")) {
                a.removeAttr("href");
            }
            if (a.hasAttr("target") && "_blank".equalsIgnoreCase(a.attr("target"))) {
                a.attr("rel", "noopener noreferrer");
            }
        }

        // Process image tags
        for (Element img : doc.select("img")) {
            String src = img.attr("src").trim();
            // Allow relative /uploads/ URLs
            if (src.startsWith("/uploads/")) {
                // Keep relative upload URL
            } else if (!src.toLowerCase().startsWith("http://") && !src.toLowerCase().startsWith("https://")) {
                // Remove invalid or non-HTTP/HTTPS src schemes (e.g. data:image, javascript:)
                img.remove();
            }
        }

        return doc.body().html();
    }

    /**
     * Sanitizes plain text fields (e.g. titles, slugs, names, short descriptions, multiline side effects/usage instructions).
     * Completely strips all HTML tags and trims whitespace, while preserving line breaks (\n and \r\n).
     */
    public String sanitizePlainText(String text) {
        if (text == null) {
            return null;
        }
        String trimmed = text.trim();
        if (trimmed.isEmpty()) {
            return "";
        }
        // Preserve line breaks (\n and \r\n) when sanitizing plain text
        String newlineMarker = "___NL_MARKER_" + java.util.UUID.randomUUID().toString() + "___";
        String withMarkers = trimmed.replace("\r\n", "\n").replace("\n", newlineMarker);
        String cleaned = Jsoup.clean(withMarkers, Safelist.none());
        return cleaned.replace(newlineMarker, "\n").trim();
    }
}
