package com.pharmacms.backend.core;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

/** Private files. Whoever may open the record may open its documents, nobody else. */
@RestController
@RequestMapping("/api/documents")
public class DocumentController {
    private static final int MAX = 10 * 1024 * 1024;

    private final Sql sql;
    private final JdbcClient db;
    private final Scope scope;

    public DocumentController(Sql sql, JdbcClient db, Scope scope) {
        this.sql = sql;
        this.db = db;
        this.scope = scope;
    }

    @GetMapping("/{type}/{ownerId}")
    public List<Row> list(@PathVariable String type, @PathVariable long ownerId) {
        check(type, ownerId, false);
        return sql.rows("SELECT d.id, d.title, d.content_type, d.size, d.created_at, u.name AS uploaded_by FROM documents d LEFT JOIN users u ON u.id = d.user_id WHERE owner_type = :t AND owner_id = :id ORDER BY d.id",
                "t", type, "id", ownerId);
    }

    @PostMapping("/{type}/{ownerId}")
    public Map<String, Long> upload(@PathVariable String type, @PathVariable long ownerId, @RequestParam MultipartFile file,
                                    @RequestParam(defaultValue = "") String title) throws IOException {
        Scope.Me me = check(type, ownerId, true);
        if (file.isEmpty()) throw new IllegalArgumentException("The file is empty");
        if (file.getSize() > MAX) throw new IllegalArgumentException("A document can be 10 MB at most");
        byte[] content = file.getBytes();
        String kind = kindOf(content); // from the content, never from the name
        String name = sql.text(title.isBlank() ? file.getOriginalFilename() : title);
        if (name == null) name = "Document";
        return Map.of("id", sql.insert("documents", "owner_type", type, "owner_id", ownerId, "user_id", me.id(), "title", name.substring(0, Math.min(255, name.length())),
                "content_type", kind, "size", content.length, "content", content, "created_at", LocalDateTime.now()));
    }

    @GetMapping("/file/{id}")
    public ResponseEntity<byte[]> file(@PathVariable long id) {
        Row d = sql.row("Document", "SELECT owner_type, owner_id, title, content_type FROM documents WHERE id = :id", "id", id);
        check(d.str("ownerType"), d.id("ownerId"), false);
        byte[] content = db.sql("SELECT content FROM documents WHERE id = ?").param(id).query((rs, n) -> rs.getBytes(1)).single();
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_TYPE, d.str("contentType")).header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(d.str("title"), StandardCharsets.UTF_8).build().toString())
                .body(content);
    }

    @DeleteMapping("/file/{id}")
    public Map<String, String> delete(@PathVariable long id) {
        Row d = sql.row("Document", "SELECT owner_type, owner_id, user_id FROM documents WHERE id = :id", "id", id);
        Scope.Me me = check(d.str("ownerType"), d.id("ownerId"), true);
        if (!me.admin() && !Long.valueOf(me.id()).equals(d.id("userId"))) throw new IllegalStateException("Only the person who added a document or an administrator can delete it");
        sql.run("DELETE FROM documents WHERE id = :id", "id", id);
        return Map.of("message", "Deleted");
    }

    private Scope.Me check(String type, long id, boolean change) {
        Scope.Me me = scope.me();
        boolean field = me.office() || me.manager() || me.rep();
        switch (type) {
            case "CUSTOMER" -> { if (!field) throw new NoSuchElementException("Customer not found"); scope.customer(me, id); }
            case "DOCTOR" -> { if (!field) throw new NoSuchElementException("Doctor not found"); scope.doctor(me, id); }
            case "EXPENSE" -> {
                Row e = sql.row("Expense", "SELECT user_id, status FROM expenses WHERE id = :id", "id", id);
                if (!me.sees(e.id("userId")) && !me.billing()) throw new NoSuchElementException("Expense not found");
                if (change && (e.id("userId") != me.id() || !"SUBMITTED".equals(e.str("status")))) throw new IllegalStateException("Receipts can only be changed by the person who claims, before approval");
            }
            case "MATERIAL" -> {
                Row m = sql.row("Material", "SELECT user_id, status FROM promo_materials WHERE id = :id", "id", id);
                boolean full = me.admin() || me.quality() || m.id("userId") == me.id();
                if (!full && !(field && "APPROVED".equals(m.str("status")))) throw new NoSuchElementException("Material not found");
                if (change && (!full || !Set.of("DRAFT", "REJECTED").contains(m.str("status")))) throw new IllegalStateException("Make a new version to change material that was submitted");
            }
            default -> throw new NoSuchElementException("Not found");
        }
        return me;
    }

    static String kindOf(byte[] b) {
        if (starts(b, 0x25, 0x50, 0x44, 0x46, 0x2D)) return "application/pdf";
        if (starts(b, 0xFF, 0xD8, 0xFF)) return "image/jpeg";
        if (starts(b, 0x89, 0x50, 0x4E, 0x47)) return "image/png";
        throw new IllegalArgumentException("Only PDF, JPG and PNG files are accepted");
    }

    private static boolean starts(byte[] b, int... magic) {
        if (b.length < magic.length) return false;
        for (int i = 0; i < magic.length; i++) if ((b[i] & 0xFF) != magic[i]) return false;
        return true;
    }
}
