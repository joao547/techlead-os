package com.techlead.os.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/** CA-13/CA-19: mesmo cookie com SESSION_SECURE=false para desenvolvimento HTTP local. */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "SESSION_SECURE=false",
                "spring.autoconfigure.exclude="
                        + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,"
                        + "org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration,"
                        + "org.springframework.boot.autoconfigure.data.jpa.JpaRepositoriesAutoConfiguration,"
                        + "org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration"
        })
class InsecureSessionCookieIntegrationTest extends AbstractSessionCookieIntegrationTest {

    @Test
    @DisplayName("CA-13: com SESSION_SECURE=false o cookie mantém os demais atributos e perde Secure")
    void loginCookieOmitsSecureWhenConfigured() {
        assertSessionCookie(false);
    }
}
