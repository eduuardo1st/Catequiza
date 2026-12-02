package com.catequiza.admin.controllers.dto;

import jakarta.validation.constraints.NotNull;

public record DadosAprovacaoFila(
        @NotNull Long idTurma,
        String observacoesInternas
) {
}
