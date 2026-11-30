package com.techlead.os.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.core.env.Environment;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.techlead.os.config.SecurityConfig;
import com.techlead.os.config.TimeConfig;
import com.techlead.os.domain.AppUser;
import com.techlead.os.exception.ConflictException;
import com.techlead.os.exception.InputValidationException;
import com.techlead.os.exception.NotFoundException;
import com.techlead.os.repository.AppUserRepository;
import com.techlead.os.service.AssigneeService;
import com.techlead.os.service.ProjectService;
import com.techlead.os.web.dto.AssigneeRequest;
import com.techlead.os.web.dto.AssigneeResponse;
import com.techlead.os.web.dto.ProjectRequest;
import com.techlead.os.web.dto.ProjectResponse;
import com.techlead.os.web.dto.WarningResponse;

/**
 * Integração HTTP via MockMvc. As pendências de CA-12/CA-19 são simuladas no
 * repositório de leitura: a E1 não expõe rotas de entrega (decisão 27).
 */
@WebMvcTest
@org.springframework.context.annotation.Import({SecurityConfig.class, TimeConfig.class})
class ApiIntegrationTest {

    private static final String USER = "techlead";
    private static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    @Autowired
    private MockMvc mvc;
    @Autowired
    private PasswordEncoder encoder;
    @Autowired
    private Environment environment;
    @MockitoBean
    private AppUserRepository users;
    @MockitoBean
    private ProjectService projectService;
    @MockitoBean
    private AssigneeService assigneeService;

    private String password;

    @BeforeEach
    void provisionAccount() {
        // Credencial de teste gerada em tempo de execução: nenhuma senha fixa no código.
        password = UUID.randomUUID().toString();
        when(users.findByUsername(USER)).thenReturn(Optional.of(new AppUser(USER, encoder.encode(password))));
    }

    // ---------------------------------------------------------------- CA-13

    @Test
    @DisplayName("CA-13: login → me → logout → me (401)")
    void loginMeLogoutMe() throws Exception {
        MockHttpSession session = login();

        mvc.perform(get("/api/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(USER));

        mvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));
        assertThat(session.isInvalid()).isTrue();

        mvc.perform(get("/api/auth/me").session(new MockHttpSession()))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Autenticação necessária."));
    }

    @Test
    @DisplayName("CA-13: rota protegida sem sessão responde 401 JSON, sem redirect")
    void protectedRouteWithoutSession() throws Exception {
        MvcResult result = mvc.perform(get("/api/projects"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").exists())
                .andReturn();
        assertThat(result.getResponse().getRedirectedUrl()).isNull();
        assertThat(result.getResponse().getHeader("Location")).isNull();
    }

    @Test
    @DisplayName("Decisão 28: deep link do SPA é encaminhado para index.html")
    void spaDeepLinkForwardsToIndex() throws Exception {
        mvc.perform(get("/projects/new"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    @DisplayName("CA-13: rota /api inexistente com sessão responde 404 JSON")
    void unknownApiRouteReturns404Json() throws Exception {
        mvc.perform(get("/api/rota-inexistente").session(login()))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Recurso não encontrado."));
    }

    @Test
    @DisplayName("CA-13: rota /api inexistente sem sessão continua respondendo 401 JSON")
    void unknownApiRouteWithoutSessionReturns401Json() throws Exception {
        mvc.perform(get("/api/rota-inexistente"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Autenticação necessária."));
    }

    @Test
    @DisplayName("CA-13: rotação do id da sessão no login")
    void sessionIdIsRotatedOnLogin() throws Exception {
        MockHttpSession previous = new MockHttpSession();
        String previousId = previous.getId();

        MvcResult result = mvc.perform(post("/api/auth/login")
                        .session(previous)
                        .contentType(JSON)
                        .content(loginBody()))
                .andExpect(status().isOk())
                .andReturn();

        MockHttpSession current = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(current).isNotNull();
        assertThat(current.getId()).isNotEqualTo(previousId);
    }

    @Test
    @DisplayName("CA-13: credenciais inválidas e corpo inválido")
    void invalidCredentialsAndBody() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(JSON)
                        .content("{\"username\":\"techlead\",\"password\":\"errada\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Usuário ou senha inválidos."))
                .andExpect(jsonPath("$.fieldErrors").doesNotExist());

        mvc.perform(post("/api/auth/login").contentType(JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.username").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());

        mvc.perform(post("/api/auth/login").contentType(JSON).content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.body").exists());
    }

    @Test
    @DisplayName("CA-13/CA-19: cookie de sessão configurado; sem CSRF em lugar algum")
    void sessionCookieAndNoCsrf() throws Exception {
        assertThat(environment.getProperty("server.servlet.session.cookie.name")).isEqualTo("TECHLEAD_SESSION");
        assertThat(environment.getProperty("server.servlet.session.cookie.http-only")).isEqualTo("true");
        assertThat(environment.getProperty("server.servlet.session.cookie.same-site")).isEqualTo("strict");
        assertThat(environment.getProperty("server.servlet.session.cookie.path")).isEqualTo("/");
        assertThat(environment.getProperty("server.servlet.session.cookie.secure")).isEqualTo("true");
        assertThat(environment.getProperty("server.servlet.session.cookie.max-age")).isNull();
        assertThat(environment.getProperty("server.servlet.session.cookie.expires")).isNull();

        MvcResult result = mvc.perform(get("/api/csrf").session(login()))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andReturn();
        assertThat(result.getResponse().getCookie("XSRF-TOKEN")).isNull();
        assertThat(result.getResponse().getHeader("X-XSRF-TOKEN")).isNull();
    }

    // ------------------------------------------------------------ CA-12/18

    @Test
    @DisplayName("CA-18: listagem de projetos com todos os status e filtro opcional")
    void listProjects() throws Exception {
        when(projectService.list(null)).thenReturn(List.of(
                project(1L, "Alpha", "ACTIVE"), project(2L, "Zebra", "ARCHIVED")));
        when(projectService.list("ARCHIVED")).thenReturn(List.of(project(2L, "Zebra", "ARCHIVED")));
        MockHttpSession session = login();

        mvc.perform(get("/api/projects").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Alpha"))
                .andExpect(jsonPath("$[0].status").value("ACTIVE"))
                .andExpect(jsonPath("$[1].name").value("Zebra"))
                .andExpect(jsonPath("$[1].status").value("ARCHIVED"))
                .andExpect(jsonPath("$[0].createdAt").value("2026-11-29T14:00:00-03:00"));
        verify(projectService).list(null);

        mvc.perform(get("/api/projects").param("status", "ARCHIVED").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("ARCHIVED"));
        verify(projectService).list("ARCHIVED");
    }

    @Test
    @DisplayName("CA-18: criação e edição de projeto com timestamps ISO-8601")
    void createAndUpdateProject() throws Exception {
        when(projectService.create(any(ProjectRequest.class))).thenReturn(project(1L, "Alpha", "ACTIVE"));
        when(projectService.update(anyLong(), any(ProjectRequest.class)))
                .thenReturn(project(1L, "Alpha nova", "ACTIVE"));
        MockHttpSession session = login();

        mvc.perform(post("/api/projects").session(session).contentType(JSON)
                        .content("{\"name\":\"Alpha\",\"color\":\"BLUE\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.createdAt").value("2026-11-29T14:00:00-03:00"));

        mvc.perform(put("/api/projects/1").session(session).contentType(JSON)
                        .content("{\"name\":\"Alpha nova\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alpha nova"));

        ArgumentCaptor<ProjectRequest> captor = ArgumentCaptor.forClass(ProjectRequest.class);
        verify(projectService).create(captor.capture());
        assertThat(captor.getValue().name()).isEqualTo("Alpha");
        assertThat(captor.getValue().color()).isEqualTo("BLUE");
    }

    @Test
    @DisplayName("CA-18: erros 400 e 404 em projetos")
    void projectValidationAndNotFound() throws Exception {
        when(projectService.create(any(ProjectRequest.class))).thenThrow(
                new InputValidationException(Map.of("name", "Nome é obrigatório.", "color", "Cor inválida.")));
        when(projectService.update(anyLong(), any(ProjectRequest.class)))
                .thenThrow(new NotFoundException("Projeto não encontrado."));
        MockHttpSession session = login();

        mvc.perform(post("/api/projects").session(session).contentType(JSON)
                        .content("{\"name\":\" \",\"color\":\"PINK\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists())
                .andExpect(jsonPath("$.fieldErrors.name").value("Nome é obrigatório."))
                .andExpect(jsonPath("$.fieldErrors.color").value("Cor inválida."));

        mvc.perform(put("/api/projects/999").session(session).contentType(JSON)
                        .content("{\"name\":\"Qualquer\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Projeto não encontrado."));
    }

    @Test
    @DisplayName("CA-12: arquivar projeto com entregas pendentes resulta em 409")
    void archiveWithPendingWorkReturns409() throws Exception {
        when(projectService.archive(1L)).thenThrow(
                new ConflictException("Não é possível arquivar projeto com 2 entregas pendentes."));
        MockHttpSession session = login();

        mvc.perform(post("/api/projects/1/archive").session(session))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Não é possível arquivar projeto com 2 entregas pendentes."));
    }

    @Test
    @DisplayName("CA-12/CA-16: arquivar e reativar projeto")
    void archiveAndReactivateProject() throws Exception {
        when(projectService.archive(1L)).thenReturn(project(1L, "Alpha", "ARCHIVED"));
        when(projectService.reactivate(1L)).thenReturn(project(1L, "Alpha", "ACTIVE"));
        MockHttpSession session = login();

        mvc.perform(post("/api/projects/1/archive").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ARCHIVED"));

        mvc.perform(post("/api/projects/1/reactivate").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    // ------------------------------------------------------------ CA-18/19

    @Test
    @DisplayName("CA-18: listagem de responsáveis inclui inativos e aceita filtro")
    void listAssignees() throws Exception {
        when(assigneeService.list(null)).thenReturn(List.of(
                assignee(1L, "Ana", "ACTIVE", null), assignee(2L, "Bruno", "INACTIVE", null)));
        when(assigneeService.list("INACTIVE")).thenReturn(List.of(assignee(2L, "Bruno", "INACTIVE", null)));
        MockHttpSession session = login();

        mvc.perform(get("/api/assignees").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].status").value("INACTIVE"))
                .andExpect(jsonPath("$[1].warning").doesNotExist());
        mvc.perform(get("/api/assignees").param("status", "INACTIVE").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    @DisplayName("CA-19: inativação com pendências devolve warning PENDING_WORK")
    void inactivateAssigneeWithWarning() throws Exception {
        WarningResponse warning = new WarningResponse("PENDING_WORK", "2 entregas pendentes.", 2);
        when(assigneeService.inactivate(1L)).thenReturn(assignee(1L, "Ana", "INACTIVE", warning));
        MockHttpSession session = login();

        mvc.perform(post("/api/assignees/1/inactivate").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INACTIVE"))
                .andExpect(jsonPath("$.warning.code").value("PENDING_WORK"))
                .andExpect(jsonPath("$.warning.count").value(2))
                .andExpect(jsonPath("$.warning.message").value("2 entregas pendentes."));
    }

    @Test
    @DisplayName("CA-19: inativação sem pendências omite o warning")
    void inactivateAssigneeWithoutWarning() throws Exception {
        when(assigneeService.inactivate(2L)).thenReturn(assignee(2L, "Bruno", "INACTIVE", null));
        MockHttpSession session = login();

        mvc.perform(post("/api/assignees/2/inactivate").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.warning").doesNotExist());
    }

    @Test
    @DisplayName("CA-16/CA-18: reativação de responsável, 400 e 404")
    void reactivateAssigneeValidationAndNotFound() throws Exception {
        when(assigneeService.reactivate(1L)).thenReturn(assignee(1L, "Ana", "ACTIVE", null));
        when(assigneeService.create(any(AssigneeRequest.class))).thenThrow(
                new InputValidationException(Map.of("email", "Informe um e-mail válido.")));
        when(assigneeService.update(anyLong(), any(AssigneeRequest.class)))
                .thenThrow(new NotFoundException("Responsável não encontrado."));
        MockHttpSession session = login();

        mvc.perform(post("/api/assignees/1/reactivate").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mvc.perform(post("/api/assignees").session(session).contentType(JSON)
                        .content("{\"name\":\"Ana\",\"email\":\"invalido\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());

        mvc.perform(put("/api/assignees/999").session(session).contentType(JSON)
                        .content("{\"name\":\"Ana\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Responsável não encontrado."));
    }

    private String loginBody() {
        return "{\"username\":\"" + USER + "\",\"password\":\"" + password + "\"}";
    }

    private MockHttpSession login() throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .contentType(JSON)
                        .content(loginBody()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(USER))
                .andReturn();
        MockHttpSession session = (MockHttpSession) result.getRequest().getSession(false);
        assertThat(session).isNotNull();
        return session;
    }

    private ProjectResponse project(long id, String name, String status) {
        return new ProjectResponse(id, name, null, null, null, status,
                "2026-11-29T14:00:00-03:00", "2026-11-29T14:05:00-03:00");
    }

    private AssigneeResponse assignee(long id, String name, String status, WarningResponse warning) {
        return new AssigneeResponse(id, name, null, status,
                "2026-11-29T14:00:00-03:00", "2026-11-29T14:05:00-03:00", warning);
    }
}
