package com.catequiza.aluno.controllers.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DadosRegistroChamada(
        @NotBlank(message = "Chamada encerrada ou PIN inválido") String pin,
        @NotNull(message = "Informe a matrícula do catequizando") Long matriculaCatequizando
) {
}
