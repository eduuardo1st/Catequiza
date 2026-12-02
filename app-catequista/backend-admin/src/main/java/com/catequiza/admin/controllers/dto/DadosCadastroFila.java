package com.catequiza.admin.controllers.dto;

import java.time.LocalDate;

public record DadosCadastroFila(
        Long matriculaCatequizando,
        String sacramentoDesejado,
        String nomeCompleto,
        LocalDate dataNascimento,
        String cep,
        String enderecoCompleto,
        String email,
        String telefoneWhatsapp,
        String nomePai,
        String estadoCivilPai,
        String telefonePai,
        String nomeMae,
        String estadoCivilMae,
        String telefoneMae,
        Boolean batizado,
        String urlCertidaoBatismo,
        Boolean primeiraComunhao,
        String urlComprovanteComunhao,
        String observacoesInternas
) {
    public DadosCadastroFila(Long matriculaCatequizando, String sacramentoDesejado) {
        this(matriculaCatequizando, sacramentoDesejado, null, null, null, null, null, null, null, null, null, null, null, null, false, null, false, null, null);
    }
}
