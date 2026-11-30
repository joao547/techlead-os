package com.techlead.os.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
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

import com.techlead.os.domain.Assignee;
import com.techlead.os.domain.AssigneeStatus;
import com.techlead.os.domain.DeliveryStatus;
import com.techlead.os.exception.InputValidationException;
import com.techlead.os.exception.NotFoundException;
import com.techlead.os.repository.AssigneeRepository;
import com.techlead.os.repository.DeliveryRepository;
import com.techlead.os.web.dto.AssigneeRequest;
import com.techlead.os.web.dto.AssigneeResponse;

/** CA-16 / CA-18 / CA-19 — aviso de pendências e reativação de responsável. */
@ExtendWith(MockitoExtension.class)
class AssigneeServiceTest {

    private static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    private static final Instant T0 = Instant.parse("2026-11-29T17:00:00Z");
    private static final Instant T1 = Instant.parse("2026-11-29T18:00:00Z");

    @Mock
    private AssigneeRepository assignees;
    @Mock
    private DeliveryRepository deliveries;
    @Mock
    private Clock clock;

    private AssigneeService service;

    @BeforeEach
    void setUp() {
        service = new AssigneeService(assignees, deliveries, clock, ZONE);
    }

    @Test
    @DisplayName("CA-19: inativação com pendências como principal retorna warning PENDING_WORK")
    void inactivateWithPendingWork() {
        Assignee assignee = assignee(AssigneeStatus.ACTIVE);
        when(assignees.findById(1L)).thenReturn(Optional.of(assignee));
        when(deliveries.findStatusesByAssigneeId(1L)).thenReturn(List.of(
                DeliveryStatus.NOT_STARTED, DeliveryStatus.BLOCKED, DeliveryStatus.COMPLETED,
                DeliveryStatus.CANCELED));
        when(clock.instant()).thenReturn(T1);
        when(assignees.save(assignee)).thenReturn(assignee);

        AssigneeResponse response = service.inactivate(1L);

        assertThat(response.status()).isEqualTo("INACTIVE");
        assertThat(response.warning()).isNotNull();
        assertThat(response.warning().code()).isEqualTo("PENDING_WORK");
        assertThat(response.warning().count()).isEqualTo(2);
        assertThat(response.warning().message()).contains("2 entregas pendentes");
        assertThat(response.updatedAt()).isEqualTo("2026-11-29T15:00:00-03:00");
        assertThat(response.createdAt()).isEqualTo("2026-11-29T14:00:00-03:00");
    }

    @Test
    @DisplayName("CA-19: sem pendências o warning é omitido e nenhuma entrega é alterada")
    void inactivateWithoutPendingWork() {
        Assignee assignee = assignee(AssigneeStatus.ACTIVE);
        when(assignees.findById(1L)).thenReturn(Optional.of(assignee));
        when(deliveries.findStatusesByAssigneeId(1L))
                .thenReturn(List.of(DeliveryStatus.COMPLETED, DeliveryStatus.CANCELED));
        when(clock.instant()).thenReturn(T1);
        when(assignees.save(assignee)).thenReturn(assignee);

        AssigneeResponse response = service.inactivate(1L);

        assertThat(response.warning()).isNull();
        assertThat(response.status()).isEqualTo("INACTIVE");
        verify(deliveries, times(1)).findStatusesByAssigneeId(1L);
        verify(clock, times(1)).instant();
    }

    @Test
    @DisplayName("CA-18: inativar novamente não altera updatedAt")
    void inactivateIsIdempotent() {
        Assignee assignee = assignee(AssigneeStatus.INACTIVE);
        when(assignees.findById(1L)).thenReturn(Optional.of(assignee));

        AssigneeResponse response = service.inactivate(1L);

        assertThat(response.warning()).isNull();
        assertThat(response.updatedAt()).isEqualTo("2026-11-29T14:00:00-03:00");
        verify(clock, never()).instant();
        verify(assignees, never()).save(any());
        verifyNoInteractions(deliveries);
    }

    @Test
    @DisplayName("CA-16: reativação de responsável e reoperação no mesmo estado")
    void reactivate() {
        Assignee inactive = assignee(AssigneeStatus.INACTIVE);
        when(assignees.findById(1L)).thenReturn(Optional.of(inactive));
        when(clock.instant()).thenReturn(T1);
        when(assignees.save(inactive)).thenReturn(inactive);

        assertThat(service.reactivate(1L).status()).isEqualTo("ACTIVE");
        assertThat(inactive.getUpdatedAt()).isEqualTo(T1);
        assertThat(service.reactivate(1L).updatedAt()).isEqualTo("2026-11-29T15:00:00-03:00");
        verify(clock, times(1)).instant();
        verify(assignees, times(1)).save(any());
    }

    @Test
    @DisplayName("CA-18: validação de nome/e-mail e criação com timestamps iguais")
    void createAndValidation() {
        when(clock.instant()).thenReturn(T0);
        when(assignees.save(any(Assignee.class))).thenAnswer(invocation -> {
            Assignee saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 3L);
            return saved;
        });

        AssigneeResponse created = service.create(new AssigneeRequest("  Ana  ", " ana@exemplo.com "));
        assertThat(created.name()).isEqualTo("Ana");
        assertThat(created.email()).isEqualTo("ana@exemplo.com");
        assertThat(created.createdAt()).isEqualTo(created.updatedAt());
        assertThat(created.status()).isEqualTo("ACTIVE");

        assertThatThrownBy(() -> service.create(new AssigneeRequest(" ", "invalido")))
                .isInstanceOf(InputValidationException.class)
                .satisfies(ex -> assertThat(((InputValidationException) ex).getFieldErrors())
                        .containsOnlyKeys("name", "email"));
        verify(assignees, times(1)).save(any());
    }

    @Test
    @DisplayName("CA-18: PUT altera updatedAt, GET não altera e id inexistente é 404")
    void updateGetAndNotFound() {
        Assignee assignee = assignee(AssigneeStatus.ACTIVE);
        when(assignees.findById(1L)).thenReturn(Optional.of(assignee));
        when(clock.instant()).thenReturn(T1);
        when(assignees.save(assignee)).thenReturn(assignee);

        assertThat(service.update(1L, new AssigneeRequest("Ana Maria", null)).updatedAt())
                .isEqualTo("2026-11-29T15:00:00-03:00");
        when(assignees.findAllByOrderByNameAscIdAsc()).thenReturn(List.of(assignee));
        assertThat(service.list(null)).extracting(AssigneeResponse::name).containsExactly("Ana Maria");
        verify(clock, times(1)).instant();

        when(assignees.findById(404L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.update(404L, new AssigneeRequest("X", null)))
                .isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.inactivate(404L)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> service.reactivate(404L)).isInstanceOf(NotFoundException.class);
    }

    @Test
    @DisplayName("CA-18: filtro por status no catálogo de responsáveis")
    void listFilters() {
        when(assignees.findByStatusOrderByNameAscIdAsc(AssigneeStatus.INACTIVE))
                .thenReturn(List.of(assignee(AssigneeStatus.INACTIVE)));
        assertThat(service.list("inactive")).extracting(AssigneeResponse::status).containsExactly("INACTIVE");
        assertThatThrownBy(() -> service.list("OTHER"))
                .isInstanceOf(InputValidationException.class)
                .satisfies(ex -> assertThat(((InputValidationException) ex).getFieldErrors()).containsKey("status"));
        verify(clock, never()).instant();
    }

    private Assignee assignee(AssigneeStatus status) {
        Assignee assignee = new Assignee("Ana", "ana@exemplo.com", T0, T0);
        ReflectionTestUtils.setField(assignee, "id", 1L);
        assignee.changeStatus(status, T0);
        return assignee;
    }
}
