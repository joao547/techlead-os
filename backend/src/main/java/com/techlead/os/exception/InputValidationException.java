package com.techlead.os.exception;

import java.util.Map;

public class InputValidationException extends RuntimeException {

    private final Map<String, String> fieldErrors;

    public InputValidationException(Map<String, String> fieldErrors) {
        super("Dados inválidos.");
        this.fieldErrors = Map.copyOf(fieldErrors);
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
