package com.catequiza.admin.controllers.dto;

import java.time.LocalDateTime;

public record DadosFrequenciaAluno(
        Long catequizandoId,
        String nomeCompleto,
        String statusPresenca,
        LocalDateTime horarioRegistro,
        String telefoneWhatsapp,
        String telefoneResponsavel,
        String nomeResponsavel,
        String observacao
) {
}
