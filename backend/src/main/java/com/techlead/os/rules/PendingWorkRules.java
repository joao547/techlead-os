package com.techlead.os.rules;

import java.util.Collection;
import java.util.EnumSet;
import java.util.List;

import com.techlead.os.domain.DeliveryStatus;

/** Regras puras para contagem de entregas pendentes (decisões 8, 19 e 21). */
public final class PendingWorkRules {

    public static final String WARNING_CODE = "PENDING_WORK";

    private static final EnumSet<DeliveryStatus> PENDING = EnumSet.of(
            DeliveryStatus.NOT_STARTED,
            DeliveryStatus.IN_PROGRESS,
            DeliveryStatus.IN_VALIDATION,
            DeliveryStatus.BLOCKED);

    private PendingWorkRules() {
    }

    /** Pendente = situação de execução diferente de COMPLETED e CANCELED. */
    public static boolean isPending(DeliveryStatus status) {
        return status != null && PENDING.contains(status);
    }

    public static List<DeliveryStatus> pendingStatuses() {
        return List.copyOf(PENDING);
    }

    public static long countPending(Collection<DeliveryStatus> statuses) {
        if (statuses == null) {
            return 0L;
        }
        return statuses.stream().filter(PendingWorkRules::isPending).count();
    }

    public static String warningMessage(long count) {
        return "Responsável principal em " + count
                + (count == 1 ? " entrega pendente." : " entregas pendentes.");
    }
}
