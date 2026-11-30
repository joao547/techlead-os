package com.techlead.os.rules;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.techlead.os.domain.DeliveryStatus;

/** CA-12 / CA-19 — pendente = status diferente de COMPLETED e CANCELED. */
class PendingWorkRulesTest {

    @Test
    @DisplayName("CA-12: classificação de pendências")
    void isPending() {
        assertThat(PendingWorkRules.isPending(DeliveryStatus.NOT_STARTED)).isTrue();
        assertThat(PendingWorkRules.isPending(DeliveryStatus.IN_PROGRESS)).isTrue();
        assertThat(PendingWorkRules.isPending(DeliveryStatus.IN_VALIDATION)).isTrue();
        assertThat(PendingWorkRules.isPending(DeliveryStatus.BLOCKED)).isTrue();
        assertThat(PendingWorkRules.isPending(DeliveryStatus.COMPLETED)).isFalse();
        assertThat(PendingWorkRules.isPending(DeliveryStatus.CANCELED)).isFalse();
        assertThat(PendingWorkRules.isPending(null)).isFalse();
        assertThat(PendingWorkRules.pendingStatuses())
                .containsExactlyInAnyOrder(DeliveryStatus.NOT_STARTED, DeliveryStatus.IN_PROGRESS,
                        DeliveryStatus.IN_VALIDATION, DeliveryStatus.BLOCKED);
    }

    @Test
    @DisplayName("CA-12/CA-19: contagem ignora concluídas e canceladas")
    void countPending() {
        assertThat(PendingWorkRules.countPending(List.of())).isZero();
        assertThat(PendingWorkRules.countPending(null)).isZero();
        assertThat(PendingWorkRules.countPending(List.of(
                DeliveryStatus.COMPLETED, DeliveryStatus.CANCELED, DeliveryStatus.NOT_STARTED))).isEqualTo(1);
        assertThat(PendingWorkRules.countPending(List.of(
                DeliveryStatus.IN_PROGRESS, DeliveryStatus.BLOCKED, DeliveryStatus.IN_VALIDATION,
                DeliveryStatus.COMPLETED))).isEqualTo(3);
    }

    @Test
    @DisplayName("CA-19: aviso PENDING_WORK no singular e no plural")
    void warningMessage() {
        assertThat(PendingWorkRules.WARNING_CODE).isEqualTo("PENDING_WORK");
        assertThat(PendingWorkRules.warningMessage(1)).contains("1 entrega pendente");
        assertThat(PendingWorkRules.warningMessage(2)).contains("2 entregas pendentes");
    }
}
