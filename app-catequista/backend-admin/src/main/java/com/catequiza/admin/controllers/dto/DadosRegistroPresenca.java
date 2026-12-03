package com.catequiza.admin.controllers.dto;

import jakarta.validation.constraints.NotNull;

public record DadosRegistroPresenca(
        @NotNull Long idAula,
        @NotNull Long matriculaCatequizando,
        @NotNull Boolean presente,
        String statusPresenca,
        String observacao
) {
    public DadosRegistroPresenca(Long idAula, Long matriculaCatequizando, Boolean presente) {
        this(idAula, matriculaCatequizando, presente, null, null);
    }
}
