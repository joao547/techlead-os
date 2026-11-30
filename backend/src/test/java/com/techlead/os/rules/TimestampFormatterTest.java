package com.techlead.os.rules;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** CA-18 / decisão 29 — ISO-8601 com offset configurado. */
class TimestampFormatterTest {

    private static final Instant INSTANT = Instant.parse("2026-11-29T17:35:12Z");

    @Test
    @DisplayName("CA-18: offset America/Sao_Paulo")
    void formatsWithConfiguredOffset() {
        assertThat(TimestampFormatter.format(INSTANT, ZoneId.of("America/Sao_Paulo")))
                .isEqualTo("2026-11-29T14:35:12-03:00");
    }

    @Test
    @DisplayName("CA-18: offset muda conforme fuso sem alterar o instante")
    void offsetDependsOnZoneOnly() {
        String utc = TimestampFormatter.format(INSTANT, ZoneId.of("UTC"));
        String berlin = TimestampFormatter.format(INSTANT, ZoneId.of("Europe/Berlin"));
        assertThat(utc).isEqualTo("2026-11-29T17:35:12Z");
        assertThat(berlin).isEqualTo("2026-11-29T18:35:12+01:00");
        assertThat(ZonedDateTime.parse(utc, DateTimeFormatter.ISO_OFFSET_DATE_TIME).toInstant()).isEqualTo(INSTANT);
        assertThat(ZonedDateTime.parse(berlin, DateTimeFormatter.ISO_OFFSET_DATE_TIME).toInstant()).isEqualTo(INSTANT);
    }

    @Test
    @DisplayName("CA-18: entradas nulas são recusadas")
    void rejectsNulls() {
        assertThatThrownBy(() -> TimestampFormatter.format(null, ZoneId.of("UTC")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> TimestampFormatter.format(INSTANT, null))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
