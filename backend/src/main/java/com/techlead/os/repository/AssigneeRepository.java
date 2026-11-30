package com.techlead.os.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.techlead.os.domain.Assignee;
import com.techlead.os.domain.AssigneeStatus;

public interface AssigneeRepository extends JpaRepository<Assignee, Long> {

    List<Assignee> findAllByOrderByNameAscIdAsc();

    List<Assignee> findByStatusOrderByNameAscIdAsc(AssigneeStatus status);
}
