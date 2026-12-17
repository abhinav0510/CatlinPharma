package com.pharmacms.backend.config;

import tools.jackson.core.JsonGenerator;
import tools.jackson.core.JsonParser;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.ValueSerializer;
import tools.jackson.databind.SerializationContext;
import tools.jackson.databind.module.SimpleModule;
import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

/**
 * Dates cross the API with their UTC offset. Without it a browser in India read the times of a
 * server running in UTC as local time (5h30 off), and scheduled posts were stored 5h30 early.
 */
@Configuration
public class JacksonConfig {
    @Bean
    JsonMapperBuilderCustomizer offsetAwareDates() {
        return builder -> builder.addModule(new SimpleModule()
                .addSerializer(LocalDateTime.class, new ValueSerializer<LocalDateTime>() {
                    @Override
                    public void serialize(LocalDateTime value, JsonGenerator gen, SerializationContext sp) {
                        gen.writeString(value.atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
                    }
                })
                .addDeserializer(LocalDateTime.class, new ValueDeserializer<LocalDateTime>() {
                    @Override
                    public LocalDateTime deserialize(JsonParser p, DeserializationContext ctx) {
                        String text = p.getValueAsString();
                        if (text == null || text.isBlank()) return null;
                        try {
                            return text.matches(".*(Z|[+-]\\d{2}:\\d{2})$")
                                    ? OffsetDateTime.parse(text).atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime()
                                    : LocalDateTime.parse(text);
                        } catch (DateTimeParseException e) {
                            return (LocalDateTime) ctx.handleWeirdStringValue(LocalDateTime.class, text, "invalid date-time");
                        }
                    }
                }));
    }
}
