package com.catequiza.admin.controllers.dto;

import com.catequiza.admin.domain.Aula;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record DadosDetalhamentoAula(
        Long id,
        Long idTurma,
        String turmaNome,
        Integer anoLetivoTurma,
        LocalDate data,
        String pin,
        LocalDateTime horarioExpiracao,
        LocalDateTime encerradoEm,
        String status,
        String descricaoConteudo,
        int totalMatriculados,
        int totalPresentes,
        int totalAusentes,
        double taxaPresenca,
        List<String> nomesAusentesResumo
) {
    public DadosDetalhamentoAula(Aula aula) {
        this(
                aula.getId(),
                aula.getTurma() != null ? aula.getTurma().getId() : null,
                aula.getTurma() != null ? aula.getTurma().getNomeTurma() : null,
                aula.getTurma() != null ? aula.getTurma().getAnoLetivo() : null,
                aula.getData(),
                aula.isAoVivo() ? aula.getPin() : null,
                aula.getHorarioExpiracao(),
                aula.getEncerradoEm(),
                aula.isAoVivo() ? Aula.STATUS_AO_VIVO : Aula.STATUS_ENCERRADA,
                aula.getDescricaoConteudo(),
                0,
                0,
                0,
                0.0,
                List.of()
        );
    }
}
