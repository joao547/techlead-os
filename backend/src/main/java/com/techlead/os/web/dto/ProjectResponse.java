package com.techlead.os.web.dto;

public record ProjectResponse(
        Long id,
        String name,
        String description,
        String color,
        String gitlabUrl,
        String status,
        String createdAt,
        String updatedAt) {
}
