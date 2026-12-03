package com.catequiza.admin.controllers.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DadosAtualizacaoFila(
        @NotNull Long id,
        @NotBlank String status,
        String observacoesInternas
) {
    public DadosAtualizacaoFila(Long id, String status) {
        this(id, status, null);
    }
}
