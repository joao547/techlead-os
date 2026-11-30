package com.techlead.os.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.techlead.os.domain.DeliveryStatus;
import com.techlead.os.domain.Project;
import com.techlead.os.domain.ProjectStatus;
import com.techlead.os.exception.ConflictException;
import com.techlead.os.exception.InputValidationException;
import com.techlead.os.exception.NotFoundException;
import com.techlead.os.repository.DeliveryRepository;
import com.techlead.os.repository.ProjectRepository;
import com.techlead.os.web.dto.ProjectRequest;
import com.techlead.os.web.dto.ProjectResponse;

/** CA-12 / CA-16 / CA-18 — regras de projeto com tempo e repositórios controlados. */
@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final Instant T0 = Instant.parse("2026-11-29T17:00:00Z");
    private static final Instant T1 = Instant.parse("2026-11-29T18:00:00Z");

    @Mock
    private ProjectRepository projects;
    @Mock
    private DeliveryRepository deliveries;
    @Mock
    private Clock clock;

    private ProjectService service;

    @BeforeEach
    void setUp() {
        service = new ProjectService(projects, deliveries, clock, ZONE);
    }

    @Test
    @DisplayName("CA-18: criação usa o mesmo instante em createdAt/updatedAt e aplica trim")
    void create() {
        when(clock.instant()).thenReturn(T0);
        when(projects.save(any(Project.class))).thenAnswer(invocation -> {
            Project saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 7L);
            return saved;
        });

        ProjectResponse response = service.create(
                new ProjectRequest("  Projeto A ", " desc ", " TEAL ", " https://gitlab.com/a "));

        assertThat(response.id()).isEqualTo(7L);
        assertThat(response.name()).isEqualTo("Projeto A");
        assertThat(response.description()).isEqualTo("desc");
        assertThat(response.color()).isEqualTo("TEAL");
        assertThat(response.gitlabUrl()).isEqualTo("https://gitlab.com/a");
        assertThat(response.status()).isEqualTo("ACTIVE");
        assertThat(response.createdAt()).isEqualTo("2026-11-29T14:00:00-03:00");
        assertThat(response.updatedAt()).isEqualTo(response.createdAt());
    }

    @Test
    @DisplayName("CA-18: entrada inválida gera fieldErrors antes de persistir")
    void rejectsInvalidInput() {
        assertThatThrownBy(() -> service.create(new ProjectRequest(" ", null, "PINK", "ftp://x")))
                .isInstanceOf(InputValidationException.class)
                .satisfies(ex -> assertThat(((InputValidationException) ex).getFieldErrors())
                        .containsOnlyKeys("name", "color", "gitlabUrl"));
        assertThatThrownBy(() -> service.update(1L, new ProjectRequest("Ok", null, null, "http://")))
                .isInstanceOf(InputValidationException.class);
        verifyNoInteractions(projects, deliveries, clock);
    }

    @Test
    @DisplayName("CA-12: arquivar com entrega pendente resulta em conflito e não altera updatedAt")
    void archiveBlockedByPendingDelivery() {
        Project project = project(ProjectStatus.ACTIVE);
        when(projects.findById(1L)).thenReturn(Optional.of(project));
        when(deliveries.findStatusesByProjectId(1L))
                .thenReturn(List.of(DeliveryStatus.COMPLETED, DeliveryStatus.IN_PROGRESS));

        assertThatThrownBy(() -> service.archive(1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("pendente");

        assertThat(project.getStatus()).isEqualTo(ProjectStatus.ACTIVE);
        assertThat(project.getUpdatedAt()).isEqualTo(T0);
        verify(projects, never()).save(any());
        verify(clock, never()).instant();
    }

    @Test
    @DisplayName("CA-12: arquivar sem pendências muda status e updatedAt")
    void archiveSucceedsWithoutPendingDeliveries() {
        Project project = project(ProjectStatus.ACTIVE);
        when(projects.findById(1L)).thenReturn(Optional.of(project));
        when(deliveries.findStatusesByProjectId(1L))
                .thenReturn(List.of(DeliveryStatus.COMPLETED, DeliveryStatus.CANCELED));
        when(clock.instant()).thenReturn(T1);
        when(projects.save(project)).thenReturn(project);

        ProjectResponse response = service.archive(1L);

        assertThat(response.status()).isEqualTo("ARCHIVED");
        assertThat(response.updatedAt()).isEqualTo("2026-11-29T15:00:00-03:00");
        assertThat(response.createdAt()).isEqualTo("2026-11-29T14:00:00-03:00");
    }

    @Test
    @DisplayName("CA-18: rearquivar sem pendências não altera updatedAt, mas valida as pendências")
    void archiveIsIdempotent() {
        Project project = project(ProjectStatus.ARCHIVED);
        when(projects.findById(1L)).thenReturn(Optional.of(project));
        when(deliveries.findStatusesByProjectId(1L)).thenReturn(List.of(DeliveryStatus.COMPLETED));

        ProjectResponse response = service.archive(1L);

        assertThat(response.status()).isEqualTo("ARCHIVED");
        assertThat(response.updatedAt()).isEqualTo("2026-11-29T14:00:00-03:00");
        verify(clock, never()).instant();
        verify(projects, never()).save(any());
        verify(deliveries).findStatusesByProjectId(1L);
    }

    @Test
    @DisplayName("CA-12: projeto já ARCHIVED com pendência também resulta em conflito")
    void archivedProjectWithPendingDeliveryIsRejected() {
        Project project = project(ProjectStatus.ARCHIVED);
        when(projects.findById(1L)).thenReturn(Optional.of(project));
        when(deliveries.findStatusesByProjectId(1L))
                .thenReturn(List.of(DeliveryStatus.IN_PROGRESS));

        assertThatThrownBy(() -> service.archive(1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("1 entrega pendente");

        assertThat(project.getUpdatedAt()).isEqualTo(T0);
        verify(clock, never()).instant();
        verify(projects, never()).save(any());
    }

    @Test
    @DisplayName("CA-16: reativação de projeto e reoperação no mesmo estado")
    void reactivate() {
        Project archived = project(ProjectStatus.ARCHIVED);
        when(projects.findById(1L)).thenReturn(Optional.of(archived));
        when(clock.instant()).thenReturn(T1);
        when(projects.save(archived)).thenReturn(archived);

        assertThat(service.reactivate(1L).status()).isEqualTo("ACTIVE");
        assertThat(archived.getUpdatedAt()).isEqualTo(T1);

        // Já ativo: não deve chamar clock nem salvar novamente.
        assertThat(service.reactivate(1L).updatedAt()).isEqualTo("2026-11-29T15:00:00-03:00");
        verify(clock, org.mockito.Mockito.times(1)).instant();
        verify(projects, org.mockito.Mockito.times(1)).save(any());
    }

    @Test
    @DisplayName("CA-18: PUT altera updatedAt; GET não altera; id inexistente resulta em 404")
    void updateGetAndNotFound() {
        Project project = project(ProjectStatus.ACTIVE);
        when(projects.findById(1L)).thenReturn(Optional.of(project));
        when(clock.instant()).thenReturn(T1);
        when(projects.save(project)).thenReturn(project);

        ProjectResponse updated = service.update(1L, new ProjectRequest("Novo nome", null, null, null));
        assertThat(updated.name()).isEqualTo("Novo nome");
        assertThat(updated.updatedAt()).isEqualTo("2026-11-29T15:00:00-03:00");

        when(projects.findAllByOrderByNameAscIdAsc()).thenReturn(List.of(project));
        List<ProjectResponse> listed = service.list(null);
        assertThat(listed).hasSize(1);
        assertThat(listed.get(0).updatedAt()).isEqualTo("2026-11-29T15:00:00-03:00");
        verify(clock, org.mockito.Mockito.times(1)).instant();

        when(projects.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.update(99L, new ProjectRequest("X", null, null, null)))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.archive(99L)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.reactivate(99L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("CA-18: listagens sem filtro e com filtro por status")
    void listFilters() {
        when(projects.findAllByOrderByNameAscIdAsc()).thenReturn(List.of(project(ProjectStatus.ACTIVE)));
        assertThat(service.list(null)).extracting(ProjectResponse::status).containsExactly("ACTIVE");
        assertThat(service.list("  ")).extracting(ProjectResponse::status).containsExactly("ACTIVE");

        when(projects.findByStatusOrderByNameAscIdAsc(ProjectStatus.ARCHIVED))
                .thenReturn(List.of(project(ProjectStatus.ARCHIVED)));
        assertThat(service.list("archived")).extracting(ProjectResponse::status).containsExactly("ARCHIVED");
        assertThatThrownBy(() -> service.list("INVALID"))
                .isInstanceOf(InputValidationException.class)
                .satisfies(ex -> assertThat(((InputValidationException) ex).getFieldErrors()).containsKey("status"));
        verify(clock, never()).instant();
    }

    private Project project(ProjectStatus status) {
        Project project = new Project("Projeto A", null, "BLUE", null, T0, T0);
        ReflectionTestUtils.setField(project, "id", 1L);
        project.changeStatus(status, T0);
        return project;
    }
}
