package com.techlead.os.web.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AssigneeResponse(
        Long id,
        String name,
        String email,
        String status,
        String createdAt,
        String updatedAt,
        WarningResponse warning) {
}
