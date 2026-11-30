package com.techlead.os.web;

import org.springframework.boot.web.servlet.error.ErrorController;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.techlead.os.web.dto.ErrorResponse;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;

/** Evita HTML/redirect em erros encaminhados pelo container para /error. */
@RestController
public class ApiErrorController implements ErrorController {

    @RequestMapping("/error")
    public ResponseEntity<ErrorResponse> error(HttpServletRequest request) {
        Object rawStatus = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        HttpStatus status = rawStatus instanceof Integer code
                ? HttpStatus.resolve(code)
                : null;
        if (status == null) {
            status = HttpStatus.INTERNAL_SERVER_ERROR;
        }
        return ResponseEntity.status(status).body(ErrorResponse.of(messageFor(status)));
    }

    private String messageFor(HttpStatus status) {
        return switch (status) {
            case NOT_FOUND -> "Recurso não encontrado.";
            case BAD_REQUEST -> "Requisição inválida.";
            case UNAUTHORIZED -> "Autenticação necessária.";
            case CONFLICT -> "Conflito com o estado atual.";
            case INTERNAL_SERVER_ERROR -> "Erro interno.";
            default -> status.getReasonPhrase();
        };
    }
}
