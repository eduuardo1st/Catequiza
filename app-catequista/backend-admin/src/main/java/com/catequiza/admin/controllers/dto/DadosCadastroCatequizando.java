package com.catequiza.admin.controllers.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;

public record DadosCadastroCatequizando(
        String cpf,
        @NotBlank String nome,
        String telefone,
        @Email String email,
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
    public DadosCadastroCatequizando(String cpf, String nome, String telefone, String email) {
        this(cpf, nome, telefone, email, null, null, null, null, null, null, null, null, null, false, null, false, null);
    }
}
