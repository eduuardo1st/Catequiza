package com.catequiza.admin.controllers.dto;

public record DadosAjustePresenca(
        String statusPresenca,
        Boolean presente,
        String observacao
) {
}
