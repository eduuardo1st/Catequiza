package com.catequiza.admin.controllers.dto;

import java.util.List;

public record DadosFrequenciaAula(
        DadosDetalhamentoAula aula,
        List<DadosFrequenciaAluno> ausentes,
        List<DadosFrequenciaAluno> presentes
) {
}
