package com.techlead.os.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.techlead.os.domain.Project;
import com.techlead.os.domain.ProjectStatus;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findAllByOrderByNameAscIdAsc();

    List<Project> findByStatusOrderByNameAscIdAsc(ProjectStatus status);
}
