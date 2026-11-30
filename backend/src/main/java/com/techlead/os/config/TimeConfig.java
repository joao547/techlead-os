package com.techlead.os.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Fuso unico da instalacao (decisao 2). */
@Configuration
public class TimeConfig {

    @Bean
    ZoneId applicationZoneId(@Value("${techlead.timezone}") String zoneId) {
        return ZoneId.of(zoneId);
    }

    @Bean
    Clock applicationClock(ZoneId applicationZoneId) {
        return Clock.system(applicationZoneId);
    }
}
