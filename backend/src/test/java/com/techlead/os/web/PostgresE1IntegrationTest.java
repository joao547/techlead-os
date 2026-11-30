package com.techlead.os.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;
import com.techlead.os.domain.DeliveryStatus;
import com.techlead.os.repository.DeliveryRepository;
import com.techlead.os.rules.TimestampFormatter;

import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * I2: regras da E1 executadas contra PostgreSQL real, com Flyway aplicado e
 * pendências preparadas por insert direto (decisão 27).
 */
@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PostgresE1IntegrationTest {

    private static final Instant T0 = Instant.parse("2000-01-01T00:00:00Z");
    private static final String USER = "techlead";
    private static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("techlead_os")
            .withUsername("techlead")
            .withPassword("techlead");

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.datasource.driver-class-name", POSTGRES::getDriverClassName);
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private PasswordEncoder encoder;
    @Autowired
    private DeliveryRepository deliveries;

    private String password;

    @BeforeEach
    void provisionAccount() {
        password = UUID.randomUUID().toString();
        jdbc.update("insert into app_user (username, password_hash) values (?, ?)",
                USER, encoder.encode(password));
    }

    @Test
    @DisplayName("I2: Flyway aplicou V1 e as JPQL de DeliveryRepository executam no PostgreSQL")
    void flywayAndDeliveryQueriesRunOnPostgres() {
        Integer migrations = jdbc.queryForObject(
                "select count(*) from flyway_schema_history where version = '1' and success = true",
                Integer.class);
        assertThat(migrations).isEqualTo(1);

        long projectId = insertProject("Alpha", "ACTIVE");
        long assigneeId = insertAssignee("Ana");
        insertDelivery("D1", projectId, assigneeId, DeliveryStatus.IN_PROGRESS);
        insertDelivery("D2", projectId, assigneeId, DeliveryStatus.COMPLETED);

        assertThat(deliveries.findStatusesByProjectId(projectId))
                .containsExactlyInAnyOrder(DeliveryStatus.IN_PROGRESS, DeliveryStatus.COMPLETED);
        assertThat(deliveries.findStatusesByAssigneeId(assigneeId))
                .containsExactlyInAnyOrder(DeliveryStatus.IN_PROGRESS, DeliveryStatus.COMPLETED);
    }

    @Test
    @DisplayName("I2/CA-12: arquivar com pendência é 409; sem pendência atualiza updatedAt e rearquivar é estável")
    void archiveUsesPendingWorkAndTimestamps() throws Exception {
        long projectId = insertProject("Alpha", "ACTIVE");
        long assigneeId = insertAssignee("Ana");
        insertDelivery("D1", projectId, assigneeId, DeliveryStatus.IN_PROGRESS);
        MockHttpSession session = login();

        mvc.perform(post("/api/projects/{id}/archive", projectId).session(session))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Não é possível arquivar projeto com 1 entrega pendente."));
        assertThat(projectStatus(projectId)).isEqualTo("ACTIVE");
        assertThat(projectUpdatedAt(projectId)).isEqualTo(T0);

        // Projeto já arquivado também não pode burlar a regra com pendências posteriores.
        long archivedId = insertProject("Já arquivado", "ARCHIVED");
        insertDelivery("D2", archivedId, assigneeId, DeliveryStatus.NOT_STARTED);
        mvc.perform(post("/api/projects/{id}/archive", archivedId).session(session))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Não é possível arquivar projeto com 1 entrega pendente."));
        assertThat(projectUpdatedAt(archivedId)).isEqualTo(T0);

        jdbc.update("delete from delivery where project_id = ?", projectId);
        mvc.perform(post("/api/projects/{id}/archive", projectId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"));
        Instant afterArchive = projectUpdatedAt(projectId);
        assertThat(afterArchive).isAfter(T0);
        assertThat(projectStatus(projectId)).isEqualTo("ARCHIVED");

        MvcResult repeated = mvc.perform(post("/api/projects/{id}/archive", projectId).session(session))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(updatedAt(repeated)).isEqualTo(format(afterArchive));
        assertThat(projectUpdatedAt(projectId)).isEqualTo(afterArchive);
    }

    @Test
    @DisplayName("I2/CA-19: inativação com pendências devolve warning com count do PostgreSQL")
    void inactivateUsesPendingWorkCountAndStableTimestamps() throws Exception {
        long assigneeId = insertAssignee("Ana");
        long projectId = insertProject("Alpha", "ACTIVE");
        insertDelivery("D1", projectId, assigneeId, DeliveryStatus.IN_PROGRESS);
        insertDelivery("D2", projectId, assigneeId, DeliveryStatus.NOT_STARTED);
        insertDelivery("D3", projectId, assigneeId, DeliveryStatus.COMPLETED);
        MockHttpSession session = login();

        mvc.perform(post("/api/assignees/{id}/inactivate", assigneeId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INACTIVE"))
                .andExpect(jsonPath("$.warning.code").value("PENDING_WORK"))
                .andExpect(jsonPath("$.warning.count").value(2))
                .andExpect(jsonPath("$.warning.message").value("Responsável principal em 2 entregas pendentes."));

        assertThat(assigneeStatus(assigneeId)).isEqualTo("INACTIVE");
        Instant afterWrite = assigneeUpdatedAt(assigneeId);
        assertThat(afterWrite).isAfter(T0);

        mvc.perform(get("/api/assignees").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].updatedAt").value(format(afterWrite)));
        assertThat(assigneeUpdatedAt(assigneeId)).isEqualTo(afterWrite);

        mvc.perform(post("/api/assignees/{id}/inactivate", assigneeId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.warning").doesNotExist());
        assertThat(assigneeUpdatedAt(assigneeId)).isEqualTo(afterWrite);
    }

    @Test
    @DisplayName("I2/CA-18: listagens ordenadas por nome e id no PostgreSQL")
    void listingsAreOrderedByNameAndId() throws Exception {
        long zebra = insertProject("Zebra", "ACTIVE");
        long alphaSecond = insertProject("Alpha", "ACTIVE");
        long alphaFirst = insertProject("Alpha", "ACTIVE");
        long anaSecond = insertAssignee("Ana");
        long anaFirst = insertAssignee("Ana");
        long bruno = insertAssignee("Bruno");
        MockHttpSession session = login();

        mvc.perform(get("/api/projects").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Alpha"))
                .andExpect(jsonPath("$[0].id").value((int) alphaSecond))
                .andExpect(jsonPath("$[1].name").value("Alpha"))
                .andExpect(jsonPath("$[1].id").value((int) alphaFirst))
                .andExpect(jsonPath("$[2].name").value("Zebra"))
                .andExpect(jsonPath("$[2].id").value((int) zebra));

        mvc.perform(get("/api/assignees").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Ana"))
                .andExpect(jsonPath("$[0].id").value((int) anaSecond))
                .andExpect(jsonPath("$[1].name").value("Ana"))
                .andExpect(jsonPath("$[1].id").value((int) anaFirst))
                .andExpect(jsonPath("$[2].name").value("Bruno"))
                .andExpect(jsonPath("$[2].id").value((int) bruno));
    }

    @Test
    @DisplayName("I2/CA-18: updatedAt muda em escrita e fica estável em GET e reoperação")
    void projectTimestampsChangeOnWriteAndAreStableOnGetAndReoperation() throws Exception {
        long projectId = insertProject("Alpha", "ACTIVE");
        MockHttpSession session = login();

        MvcResult before = mvc.perform(get("/api/projects").session(session))
                .andExpect(status().isOk())
                .andReturn();
        String initial = JsonPath.read(before.getResponse().getContentAsString(), "$[0].updatedAt");

        MvcResult afterPut = mvc.perform(put("/api/projects/{id}", projectId).session(session).contentType(JSON)
                        .content("{\"name\":\"Alpha nova\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String putUpdatedAt = updatedAt(afterPut);
        Instant afterPutInstant = projectUpdatedAt(projectId);
        assertThat(putUpdatedAt).isNotEqualTo(initial).isEqualTo(format(afterPutInstant));

        mvc.perform(get("/api/projects").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].updatedAt").value(putUpdatedAt));
        assertThat(projectUpdatedAt(projectId)).isEqualTo(afterPutInstant);

        MvcResult afterReactivate = mvc.perform(post("/api/projects/{id}/reactivate", projectId).session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andReturn();
        assertThat(updatedAt(afterReactivate)).isEqualTo(putUpdatedAt);
        assertThat(projectUpdatedAt(projectId)).isEqualTo(afterPutInstant);
    }

    private MockHttpSession login() throws Exception {
        String body = "{\"username\":\"" + USER + "\",\"password\":\"" + password + "\"}";
        MvcResult result = mvc.perform(post("/api/auth/login").contentType(JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(USER))
                .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(session).isNotNull();
        return session;
    }

    private long insertProject(String name, String status) {
        return jdbc.queryForObject("""
                insert into project (name, description, color, gitlab_url, status, created_at, updated_at)
                values (?, ?, ?, ?, ?, ?, ?) returning id
                """, Long.class, name, null, "BLUE", null, status, Timestamp.from(T0), Timestamp.from(T0));
    }

    private long insertAssignee(String name) {
        return jdbc.queryForObject("""
                insert into assignee (name, email, status, created_at, updated_at)
                values (?, ?, 'ACTIVE', ?, ?) returning id
                """, Long.class, name, null, Timestamp.from(T0), Timestamp.from(T0));
    }

    private void insertDelivery(String title, long projectId, long assigneeId, DeliveryStatus status) {
        jdbc.update("""
                insert into delivery (title, project_id, assignee_id, status, created_at, updated_at)
                values (?, ?, ?, ?, ?, ?)
                """, title, projectId, assigneeId, status.name(), Timestamp.from(T0), Timestamp.from(T0));
    }

    private String projectStatus(long id) {
        return jdbc.queryForObject("select status from project where id = ?", String.class, id);
    }

    private Instant projectUpdatedAt(long id) {
        return jdbc.queryForObject("select updated_at from project where id = ?", Timestamp.class, id).toInstant();
    }

    private String assigneeStatus(long id) {
        return jdbc.queryForObject("select status from assignee where id = ?", String.class, id);
    }

    private Instant assigneeUpdatedAt(long id) {
        return jdbc.queryForObject("select updated_at from assignee where id = ?", Timestamp.class, id).toInstant();
    }

    private String updatedAt(MvcResult result) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), "$.updatedAt");
    }

    private String format(Instant instant) {
        return TimestampFormatter.format(instant, java.time.ZoneId.of("America/Sao_Paulo"));
    }
}
