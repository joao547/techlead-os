package com.techlead.os.service;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.techlead.os.domain.Assignee;
import com.techlead.os.domain.AssigneeStatus;
import com.techlead.os.exception.InputValidationException;
import com.techlead.os.exception.NotFoundException;
import com.techlead.os.repository.AssigneeRepository;
import com.techlead.os.repository.DeliveryRepository;
import com.techlead.os.rules.CatalogValidation;
import com.techlead.os.rules.PendingWorkRules;
import com.techlead.os.rules.TimestampFormatter;
import com.techlead.os.web.dto.AssigneeRequest;
import com.techlead.os.web.dto.AssigneeResponse;
import com.techlead.os.web.dto.WarningResponse;

@Service
@Transactional(readOnly = true)
public class AssigneeService {

    private final AssigneeRepository assignees;
    private final DeliveryRepository deliveries;
    private final Clock clock;
    private final ZoneId zoneId;

    public AssigneeService(AssigneeRepository assignees, DeliveryRepository deliveries,
                           Clock clock, ZoneId zoneId) {
        this.assignees = assignees;
        this.deliveries = deliveries;
        this.clock = clock;
        this.zoneId = zoneId;
    }

    public List<AssigneeResponse> list(String status) {
        if (status == null || status.isBlank()) {
            return assignees.findAllByOrderByNameAscIdAsc().stream().map(this::toResponse).toList();
        }
        AssigneeStatus filter = parseStatus(status);
        return assignees.findByStatusOrderByNameAscIdAsc(filter).stream().map(this::toResponse).toList();
    }

    @Transactional
    public AssigneeResponse create(AssigneeRequest request) {
        Map<String, String> errors = CatalogValidation.validateAssignee(request.name(), request.email());
        if (!errors.isEmpty()) {
            throw new InputValidationException(errors);
        }
        Instant now = clock.instant();
        Assignee assignee = new Assignee(normalize(request.name()), normalize(request.email()), now, now);
        return toResponse(assignees.save(assignee));
    }

    @Transactional
    public AssigneeResponse update(Long id, AssigneeRequest request) {
        Map<String, String> errors = CatalogValidation.validateAssignee(request.name(), request.email());
        if (!errors.isEmpty()) {
            throw new InputValidationException(errors);
        }
        Assignee assignee = findById(id);
        assignee.updateDetails(normalize(request.name()), normalize(request.email()), clock.instant());
        return toResponse(assignees.save(assignee));
    }

    @Transactional
    public AssigneeResponse inactivate(Long id) {
        Assignee assignee = findById(id);
        if (assignee.getStatus() == AssigneeStatus.INACTIVE) {
            return toResponse(assignee); // reoperação no mesmo estado não altera updatedAt
        }
        long pending = PendingWorkRules.countPending(deliveries.findStatusesByAssigneeId(id));
        assignee.changeStatus(AssigneeStatus.INACTIVE, clock.instant());
        AssigneeResponse response = toResponse(assignees.save(assignee));
        if (pending > 0) {
            WarningResponse warning = new WarningResponse(
                    PendingWorkRules.WARNING_CODE, PendingWorkRules.warningMessage(pending), pending);
            return new AssigneeResponse(
                    response.id(), response.name(), response.email(), response.status(),
                    response.createdAt(), response.updatedAt(), warning);
        }
        return response;
    }

    @Transactional
    public AssigneeResponse reactivate(Long id) {
        Assignee assignee = findById(id);
        if (assignee.getStatus() == AssigneeStatus.ACTIVE) {
            return toResponse(assignee); // reoperação no mesmo estado não altera updatedAt
        }
        assignee.changeStatus(AssigneeStatus.ACTIVE, clock.instant());
        return toResponse(assignees.save(assignee));
    }

    private Assignee findById(Long id) {
        return assignees.findById(id).orElseThrow(() -> new NotFoundException("Responsável não encontrado."));
    }

    private AssigneeStatus parseStatus(String value) {
        try {
            return AssigneeStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new InputValidationException(Map.of("status", "Status inválido. Use ACTIVE ou INACTIVE."));
        }
    }

    private String normalize(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }

    private AssigneeResponse toResponse(Assignee assignee) {
        return new AssigneeResponse(
                assignee.getId(),
                assignee.getName(),
                assignee.getEmail(),
                assignee.getStatus().name(),
                TimestampFormatter.format(assignee.getCreatedAt(), zoneId),
                TimestampFormatter.format(assignee.getUpdatedAt(), zoneId),
                null);
    }
}
