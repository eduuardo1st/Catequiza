package com.catequiza.admin.controllers.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record DadosAtualizacaoCatequizando(
        @NotNull Long matricula,
        String nome,
        String telefone,
        String email,
        LocalDate dataNascimento,
        String cep,
        String enderecoCompleto,
        String nomePai,
        String estadoCivilPai,
        String telefonePai,
        String nomeMae,
        String estadoCivilMae,
        String telefoneMae,
        Boolean batizado,
        String urlCertidaoBatismo,
        Boolean primeiraComunhao,
        String urlComprovanteComunhao
) {
    public DadosAtualizacaoCatequizando(Long matricula, String nome, String telefone, String email) {
        this(matricula, nome, telefone, email, null, null, null, null, null, null, null, null, null, null, null, null, null);
    }
}
