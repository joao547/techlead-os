package com.techlead.os.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpStatus.OK;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import com.techlead.os.domain.AppUser;
import com.techlead.os.repository.AppUserRepository;
import com.techlead.os.repository.AssigneeRepository;
import com.techlead.os.repository.DeliveryRepository;
import com.techlead.os.repository.ProjectRepository;

/**
 * Sobe o Tomcat embedded para observar o header Set-Cookie de verdade: o
 * MockMvc não gera cookies de sessão porque o container servlet é simulado.
 * A persistência é substituída por mocks — este teste cobre apenas a sessão.
 */
abstract class AbstractSessionCookieIntegrationTest {

    protected static final String USER = "techlead";

    @LocalServerPort
    private int port;

    @Autowired
    private TestRestTemplate rest;
    @Autowired
    private PasswordEncoder encoder;
    @MockitoBean
    private AppUserRepository users;
    @MockitoBean
    private ProjectRepository projects;
    @MockitoBean
    private AssigneeRepository assignees;
    @MockitoBean
    private DeliveryRepository deliveries;

    private String password;

    @BeforeEach
    void provisionAccount() {
        password = UUID.randomUUID().toString();
        when(users.findByUsername(USER))
                .thenReturn(Optional.of(new AppUser(USER, encoder.encode(password))));
    }

    protected void assertSessionCookie(boolean expectSecure) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        String body = "{\"username\":\"" + USER + "\",\"password\":\"" + password + "\"}";

        ResponseEntity<String> response = rest.exchange(
                "http://localhost:" + port + "/api/auth/login",
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                String.class);

        assertThat(response.getStatusCode()).isEqualTo(OK);
        List<String> cookies = response.getHeaders().get(HttpHeaders.SET_COOKIE);
        assertThat(cookies).as("Set-Cookie não presente no login").isNotNull();
        String cookie = cookies.stream()
                .filter(value -> value.startsWith("TECHLEAD_SESSION="))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Cookie TECHLEAD_SESSION ausente: " + cookies));

        List<String> parts = Arrays.stream(cookie.split(";"))
                .map(String::trim)
                .toList();

        assertThat(parts.get(0)).startsWith("TECHLEAD_SESSION=");
        assertThat(parts).as("cookie: " + cookie).anyMatch(part -> part.equalsIgnoreCase("HttpOnly"));
        assertThat(parts).as("cookie: " + cookie).anyMatch(part -> part.equalsIgnoreCase("SameSite=Strict"));
        assertThat(parts).as("cookie: " + cookie).anyMatch(part -> part.equalsIgnoreCase("Path=/"));
        if (expectSecure) {
            assertThat(parts).as("cookie: " + cookie).anyMatch(part -> part.equalsIgnoreCase("Secure"));
        } else {
            assertThat(parts).as("cookie: " + cookie).noneMatch(part -> part.equalsIgnoreCase("Secure"));
        }
        assertThat(parts).as("cookie: " + cookie)
                .noneMatch(part -> part.toLowerCase(Locale.ROOT).startsWith("max-age="));
        assertThat(parts).as("cookie: " + cookie)
                .noneMatch(part -> part.toLowerCase(Locale.ROOT).startsWith("expires="));
    }
}
