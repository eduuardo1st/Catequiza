package com.catequiza.admin.controllers.dto;

import com.catequiza.admin.domain.FilaEspera;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record DadosDetalhamentoFila(
        Long id,
        Long matriculaCatequizando,
        String sacramentoDesejado,
        LocalDate dataSolicitacao,
        LocalDateTime criadoEm,
        String status,
        String tallyResponseId,
        LocalDateTime dataEnvioTally,
        String nomeCompleto,
        String nomeCatequizando,
        String cpfCatequizando,
        LocalDate dataNascimento,
        String cep,
        String enderecoCompleto,
        String email,
        String telefoneWhatsapp,
        String telefoneCatequizando,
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
        String observacoesInternas,
        Long turmaAlocadaId,
        String nomeTurmaAlocada
) {

    public DadosDetalhamentoFila(FilaEspera fila) {
        this(
                fila.getId(),
                fila.getCatequizando() != null ? fila.getCatequizando().getMatricula() : null,
                fila.getSacramentoDesejado(),
                fila.getDataSolicitacao(),
                fila.getCriadoEm() != null
                        ? fila.getCriadoEm()
                        : (fila.getDataEnvioTally() != null
                                ? fila.getDataEnvioTally()
                                : (fila.getDataSolicitacao() != null ? fila.getDataSolicitacao().atStartOfDay() : null)),
                fila.getStatus(),
                fila.getTallyResponseId(),
                fila.getDataEnvioTally(),
                fila.getNomeCompleto() != null
                        ? fila.getNomeCompleto()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getNome() : null),
                fila.getNomeCompleto() != null
                        ? fila.getNomeCompleto()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getNome() : null),
                fila.getCatequizando() != null ? fila.getCatequizando().getCpf() : null,
                fila.getDataNascimento() != null
                        ? fila.getDataNascimento()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getDataNascimento() : null),
                fila.getCep() != null
                        ? fila.getCep()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getCep() : null),
                fila.getEnderecoCompleto() != null
                        ? fila.getEnderecoCompleto()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getEnderecoCompleto() : null),
                fila.getEmail() != null
                        ? fila.getEmail()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getEmail() : null),
                fila.getTelefoneWhatsapp() != null
                        ? fila.getTelefoneWhatsapp()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getTelefone() : null),
                fila.getTelefoneWhatsapp() != null
                        ? fila.getTelefoneWhatsapp()
                        : (fila.getCatequizando() != null ? fila.getCatequizando().getTelefone() : null),
                fila.getNomePai(),
                fila.getEstadoCivilPai(),
                fila.getTelefonePai(),
                fila.getNomeMae(),
                fila.getEstadoCivilMae(),
                fila.getTelefoneMae(),
                Boolean.TRUE.equals(fila.getBatizado()),
                fila.getUrlCertidaoBatismo(),
                Boolean.TRUE.equals(fila.getPrimeiraComunhao()),
                fila.getUrlComprovanteComunhao(),
                fila.getObservacoesInternas(),
                fila.getTurmaAlocada() != null ? fila.getTurmaAlocada().getId() : null,
                fila.getTurmaAlocada() != null ? fila.getTurmaAlocada().getNomeTurma() : null
        );
    }
}
