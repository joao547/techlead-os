package com.techlead.os.build;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * O empacotamento depende do build do Vite. O maven-resources-plugin copia o
 * conteúdo, mas não falha sozinho quando o diretório não existe; este teste
 * garante uma mensagem clara antes do prepare-package.
 */
class FrontendDistributionTest {

    private static final String HINT = "Execute 'npm ci && npm run build' em frontend/ antes de empacotar.";

    @Test
    @DisplayName("B1: frontend/dist deve conter index.html e assets para o artefato único")
    void frontendDistributionIsPresent() {
        Path dist = Path.of("..", "frontend", "dist");
        Path index = dist.resolve("index.html");
        Path assets = dist.resolve("assets");

        assertThat(index.toFile()).as("frontend/dist/index.html não encontrado. " + HINT).isFile();
        assertThat(assets.toFile()).as("frontend/dist/assets não encontrado. " + HINT).isDirectory();
        assertThat(assets.toFile().list()).as("frontend/dist/assets está vazio. " + HINT).isNotEmpty();
    }
}
