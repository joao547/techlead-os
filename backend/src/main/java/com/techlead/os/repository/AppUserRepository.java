package com.techlead.os.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.techlead.os.domain.AppUser;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {

    Optional<AppUser> findByUsername(String username);
}
