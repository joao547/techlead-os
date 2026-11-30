package com.techlead.os.web;

import java.io.IOException;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.techlead.os.web.dto.ErrorResponse;

import jakarta.servlet.http.HttpServletResponse;

public final class JsonResponses {

    private JsonResponses() {
    }

    public static void write(ObjectMapper mapper, HttpServletResponse response,
                      HttpStatus status, ErrorResponse body) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        mapper.writeValue(response.getWriter(), body);
    }
}
