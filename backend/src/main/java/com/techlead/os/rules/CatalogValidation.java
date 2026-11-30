package com.techlead.os.rules;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/** Regras puras de validação dos catálogos da E1 (fora das entidades JPA). */
public final class CatalogValidation {

    public static final Set<String> ALLOWED_COLORS =
            Set.of("BLUE", "GREEN", "AMBER", "RED", "PURPLE", "TEAL");

    private static final Pattern SIMPLE_EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private CatalogValidation() {
    }

    public static Map<String, String> validateProject(String name, String description,
                                                      String color, String gitlabUrl) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (name == null || name.trim().isEmpty()) {
            errors.put("name", "Nome é obrigatório.");
        }
        if (color != null && !color.trim().isEmpty() && !ALLOWED_COLORS.contains(color.trim())) {
            errors.put("color", "Cor inválida. Use uma das opções: " + String.join(", ", ALLOWED_COLORS) + ".");
        }
        if (gitlabUrl != null && !gitlabUrl.trim().isEmpty() && !isHttpUrl(gitlabUrl.trim())) {
            errors.put("gitlabUrl", "Informe uma URL http(s) válida.");
        }
        return errors;
    }

    public static Map<String, String> validateAssignee(String name, String email) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (name == null || name.trim().isEmpty()) {
            errors.put("name", "Nome é obrigatório.");
        }
        if (email != null && !email.trim().isEmpty() && !SIMPLE_EMAIL.matcher(email.trim()).matches()) {
            errors.put("email", "Informe um e-mail válido.");
        }
        return errors;
    }

    private static boolean isHttpUrl(String value) {
        try {
            URI uri = URI.create(value);
            String scheme = uri.getScheme();
            return scheme != null
                    && ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                    && uri.getHost() != null
                    && !uri.getHost().isBlank();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
