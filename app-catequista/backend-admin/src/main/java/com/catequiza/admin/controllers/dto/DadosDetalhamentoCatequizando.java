package com.catequiza.admin.controllers.dto;

import com.catequiza.admin.domain.Catequizando;
import java.time.LocalDate;

public record DadosDetalhamentoCatequizando(
        Long matricula,
        String cpf,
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
    public DadosDetalhamentoCatequizando(Long matricula, String cpf, String nome, String telefone, String email) {
        this(matricula, cpf, nome, telefone, email, null, null, null, null, null, null, null, null, null, false, null, false, null);
    }

    public DadosDetalhamentoCatequizando(Catequizando catequizando) {
        this(
                catequizando.getMatricula(),
                catequizando.getCpf(),
                catequizando.getNome(),
                catequizando.getTelefone(),
                catequizando.getEmail(),
                catequizando.getDataNascimento(),
                catequizando.getCep(),
                catequizando.getEnderecoCompleto(),
                catequizando.getNomePai(),
                catequizando.getEstadoCivilPai(),
                catequizando.getTelefonePai(),
                catequizando.getNomeMae(),
                catequizando.getEstadoCivilMae(),
                catequizando.getTelefoneMae(),
                catequizando.getBatizado(),
                catequizando.getUrlCertidaoBatismo(),
                catequizando.getPrimeiraComunhao(),
                catequizando.getUrlComprovanteComunhao()
        );
    }
}
