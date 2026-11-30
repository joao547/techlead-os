package com.techlead.os.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.techlead.os.domain.Delivery;
import com.techlead.os.domain.DeliveryStatus;

/**
 * Somente consultas de pendencias na E1. Nao ha escrita nem rotas de entrega.
 * Os filtros por project_id/assignee_id garantem que apenas o responsavel
 * principal da entrega seja considerado no aviso de inativacao.
 */
public interface DeliveryRepository extends JpaRepository<Delivery, Long> {

    @Query("select d.status from Delivery d where d.project.id = :projectId")
    List<DeliveryStatus> findStatusesByProjectId(@Param("projectId") Long projectId);

    @Query("select d.status from Delivery d where d.assignee.id = :assigneeId")
    List<DeliveryStatus> findStatusesByAssigneeId(@Param("assigneeId") Long assigneeId);
}
