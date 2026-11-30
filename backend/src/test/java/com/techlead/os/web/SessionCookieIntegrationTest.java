package com.techlead.os.web;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/** CA-13/CA-19: cookie emitido pelo Tomcat com SESSION_SECURE padrão (true). */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "spring.autoconfigure.exclude="
                        + "org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,"
                        + "org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration,"
                        + "org.springframework.boot.autoconfigure.data.jpa.JpaRepositoriesAutoConfiguration,"
                        + "org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration"
        })
class SessionCookieIntegrationTest extends AbstractSessionCookieIntegrationTest {

    @Test
    @DisplayName("CA-13: Set-Cookie do login é HttpOnly, SameSite=Strict, Path=/, Secure e sem expiração")
    void loginCookieIsHardened() {
        assertSessionCookie(true);
    }
}
