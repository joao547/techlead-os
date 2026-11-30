package com.techlead.os.rules;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** CA-18 — validações de catálogo e paleta fixa. */
class CatalogValidationTest {

    @Test
    @DisplayName("CA-18: nome obrigatório não vazio após trim")
    void nameIsRequiredAfterTrim() {
        assertThat(CatalogValidation.validateProject("   ", null, null, null))
                .containsEntry("name", "Nome é obrigatório.");
        assertThat(CatalogValidation.validateAssignee(null, null))
                .containsEntry("name", "Nome é obrigatório.");
        assertThat(CatalogValidation.validateProject(" Projeto A ", null, null, null)).isEmpty();
    }

    @Test
    @DisplayName("CA-18: paleta fixa de cores")
    void colorPalette() {
        for (String color : CatalogValidation.ALLOWED_COLORS) {
            assertThat(CatalogValidation.validateProject("Projeto", null, color, null)).isEmpty();
        }
        assertThat(CatalogValidation.ALLOWED_COLORS)
                .containsExactlyInAnyOrder("BLUE", "GREEN", "AMBER", "RED", "PURPLE", "TEAL");

        Map<String, String> errors = CatalogValidation.validateProject("Projeto", null, "#123ABC", null);
        assertThat(errors).containsKey("color").hasSize(1);
        assertThat(errors.get("color")).contains("BLUE", "TEAL");
        assertThat(CatalogValidation.validateProject("Projeto", null, "  TEAL  ", null)).isEmpty();
        assertThat(CatalogValidation.validateProject("Projeto", null, "  ", null)).isEmpty();
    }

    @Test
    @DisplayName("CA-18: gitlabUrl aceita apenas http(s) bem formada")
    void gitlabUrl() {
        assertThat(CatalogValidation.validateProject("Projeto", null, null, "https://gitlab.com/grupo/projeto")).isEmpty();
        assertThat(CatalogValidation.validateProject("Projeto", null, null, "http://localhost:8080/")).isEmpty();
        assertThat(CatalogValidation.validateProject("Projeto", null, null, null)).isEmpty();

        assertThat(CatalogValidation.validateProject("Projeto", null, null, "ftp://gitlab.com/x"))
                .containsKey("gitlabUrl");
        assertThat(CatalogValidation.validateProject("Projeto", null, null, "gitlab.com/x"))
                .containsKey("gitlabUrl");
        assertThat(CatalogValidation.validateProject("Projeto", null, null, "http://"))
                .containsKey("gitlabUrl");
        assertThat(CatalogValidation.validateProject("Projeto", null, null, "https://server com/espaço"))
                .containsKey("gitlabUrl");
    }

    @Test
    @DisplayName("CA-18: e-mail simples e opcional")
    void emailValidation() {
        assertThat(CatalogValidation.validateAssignee("Ana", "ana@example.com")).isEmpty();
        assertThat(CatalogValidation.validateAssignee("Ana", "ana.silva+tag@example.com.br")).isEmpty();
        assertThat(CatalogValidation.validateAssignee("Ana", null)).isEmpty();
        assertThat(CatalogValidation.validateAssignee("Ana", "   ")).isEmpty();

        assertThat(CatalogValidation.validateAssignee("Ana", "ana")).containsKey("email");
        assertThat(CatalogValidation.validateAssignee("Ana", "ana@exemplo")).containsKey("email");
        assertThat(CatalogValidation.validateAssignee("Ana", "ana @exemplo.com")).containsKey("email");
    }

    @Test
    @DisplayName("CA-18: fieldErrors usa as chaves exatas do JSON e mensagens em português")
    void fieldErrorKeys() {
        Map<String, String> errors = CatalogValidation.validateProject(" ", null, "PINK", "ftp://x");
        assertThat(errors).containsOnlyKeys("name", "color", "gitlabUrl");
        assertThat(errors.values()).allSatisfy(message -> assertThat(message).isNotBlank());
    }
}
