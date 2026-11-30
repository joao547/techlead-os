package com.techlead.os.rules;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/** ISO-8601 com offset do timezone configurado (decisão 29). */
public final class TimestampFormatter {

    private TimestampFormatter() {
    }

    public static String format(Instant instant, ZoneId zoneId) {
        if (instant == null) {
            throw new IllegalArgumentException("Instant não pode ser nulo.");
        }
        if (zoneId == null) {
            throw new IllegalArgumentException("ZoneId não pode ser nulo.");
        }
        return DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(instant.atZone(zoneId));
    }
}
