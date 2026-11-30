package com.techlead.os.service;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.techlead.os.domain.Project;
import com.techlead.os.domain.ProjectStatus;
import com.techlead.os.exception.ConflictException;
import com.techlead.os.exception.InputValidationException;
import com.techlead.os.exception.NotFoundException;
import com.techlead.os.repository.DeliveryRepository;
import com.techlead.os.repository.ProjectRepository;
import com.techlead.os.rules.CatalogValidation;
import com.techlead.os.rules.PendingWorkRules;
import com.techlead.os.rules.TimestampFormatter;
import com.techlead.os.web.dto.ProjectRequest;
import com.techlead.os.web.dto.ProjectResponse;

@Service
@Transactional(readOnly = true)
public class ProjectService {

    private final ProjectRepository projects;
    private final DeliveryRepository deliveries;
    private final Clock clock;
    private final ZoneId zoneId;

    public ProjectService(ProjectRepository projects, DeliveryRepository deliveries,
                          Clock clock, ZoneId zoneId) {
        this.projects = projects;
        this.deliveries = deliveries;
        this.clock = clock;
        this.zoneId = zoneId;
    }

    public List<ProjectResponse> list(String status) {
        if (status == null || status.isBlank()) {
            return projects.findAllByOrderByNameAscIdAsc().stream().map(this::toResponse).toList();
        }
        ProjectStatus filter = parseStatus(status);
        return projects.findByStatusOrderByNameAscIdAsc(filter).stream().map(this::toResponse).toList();
    }

    @Transactional
    public ProjectResponse create(ProjectRequest request) {
        Map<String, String> errors = CatalogValidation.validateProject(
                request.name(), request.description(), request.color(), request.gitlabUrl());
        if (!errors.isEmpty()) {
            throw new InputValidationException(errors);
        }
        Instant now = clock.instant();
        Project project = new Project(
                normalize(request.name()),
                normalize(request.description()),
                normalize(request.color()),
                normalize(request.gitlabUrl()),
                now, now);
        return toResponse(projects.save(project));
    }

    @Transactional
    public ProjectResponse update(Long id, ProjectRequest request) {
        Map<String, String> errors = CatalogValidation.validateProject(
                request.name(), request.description(), request.color(), request.gitlabUrl());
        if (!errors.isEmpty()) {
            throw new InputValidationException(errors);
        }
        Project project = findById(id);
        project.updateDetails(
                normalize(request.name()),
                normalize(request.description()),
                normalize(request.color()),
                normalize(request.gitlabUrl()),
                clock.instant());
        return toResponse(projects.save(project));
    }

    @Transactional
    public ProjectResponse archive(Long id) {
        Project project = findById(id);
        // Pendências são validadas antes do atalho de idempotência: um projeto já
        // ARCHIVED não pode ganhar entregas pendentes e burlar a regra do CA-12.
        long pending = PendingWorkRules.countPending(deliveries.findStatusesByProjectId(id));
        if (pending > 0) {
            throw new ConflictException("Não é possível arquivar projeto com "
                    + pending + (pending == 1 ? " entrega pendente." : " entregas pendentes."));
        }
        if (project.getStatus() == ProjectStatus.ARCHIVED) {
            return toResponse(project); // reoperação no mesmo estado não altera updatedAt
        }
        project.changeStatus(ProjectStatus.ARCHIVED, clock.instant());
        return toResponse(projects.save(project));
    }

    @Transactional
    public ProjectResponse reactivate(Long id) {
        Project project = findById(id);
        if (project.getStatus() == ProjectStatus.ACTIVE) {
            return toResponse(project); // reoperação no mesmo estado não altera updatedAt
        }
        project.changeStatus(ProjectStatus.ACTIVE, clock.instant());
        return toResponse(projects.save(project));
    }

    private Project findById(Long id) {
        return projects.findById(id).orElseThrow(() -> new NotFoundException("Projeto não encontrado."));
    }

    private ProjectStatus parseStatus(String value) {
        try {
            return ProjectStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new InputValidationException(Map.of("status", "Status inválido. Use ACTIVE ou ARCHIVED."));
        }
    }

    private String normalize(String value) {
        if (value == null || value.trim().isEmpty()) {
            return null;
        }
        return value.trim();
    }

    private ProjectResponse toResponse(Project project) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getColor(),
                project.getGitlabUrl(),
                project.getStatus().name(),
                TimestampFormatter.format(project.getCreatedAt(), zoneId),
                TimestampFormatter.format(project.getUpdatedAt(), zoneId));
    }
}
