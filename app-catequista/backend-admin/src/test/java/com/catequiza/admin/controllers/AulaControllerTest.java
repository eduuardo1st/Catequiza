package com.catequiza.admin.controllers;

import com.catequiza.admin.controllers.dto.DadosAjustePresenca;
import com.catequiza.admin.controllers.dto.DadosCadastroAula;
import com.catequiza.admin.controllers.dto.DadosDetalhamentoAula;
import com.catequiza.admin.controllers.dto.DadosFrequenciaAluno;
import com.catequiza.admin.controllers.dto.DadosFrequenciaAula;
import com.catequiza.admin.domain.Aula;
import com.catequiza.admin.repositories.CatequistaRepository;
import com.catequiza.admin.security.TokenService;
import com.catequiza.admin.services.AulaService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AulaController.class)
@AutoConfigureMockMvc(addFilters = false)
class AulaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AulaService aulaService;

    @MockBean
    private TokenService tokenService;

    @MockBean
    private CatequistaRepository catequistaRepository;

    @Test
    void cadastrarAulaDeveRetornar201ComPinAtivo() throws Exception {
        DadosDetalhamentoAula resposta = new DadosDetalhamentoAula(
                10L,
                1L,
                "1ª Eucaristia - Turma São Pedro",
                2026,
                LocalDate.of(2026, 10, 15),
                "AB34CD",
                LocalDateTime.now().plusHours(2),
                null,
                Aula.STATUS_AO_VIVO,
                "Aula sobre Batismo",
                20,
                0,
                20,
                0.0,
                List.of("Ana Clara", "Pedro Henrique")
        );

        when(aulaService.cadastrar(any(DadosCadastroAula.class))).thenReturn(resposta);

        String dadosCadastro = """
                {
                    "idTurma": 1,
                    "data": "2026-10-15",
                    "descricaoConteudo": "Aula sobre Batismo"
                }
                """;

        mockMvc.perform(post("/aulas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(dadosCadastro))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("AO_VIVO"))
                .andExpect(jsonPath("$.pin").value("AB34CD"));
    }

    @Test
    void listarAulasDeveRetornarMetricasDeFrequenciaEPinNuloParaEncerradas() throws Exception {
        DadosDetalhamentoAula encerrada = new DadosDetalhamentoAula(
                11L,
                1L,
                "1ª Eucaristia - Turma São Pedro",
                2026,
                LocalDate.of(2026, 10, 8),
                null,
                LocalDateTime.of(2026, 10, 8, 12, 0),
                LocalDateTime.of(2026, 10, 8, 11, 30),
                Aula.STATUS_ENCERRADA,
                "Os Dez Mandamentos",
                10,
                8,
                2,
                80.0,
                List.of("Ana Clara", "Pedro Henrique")
        );

        when(aulaService.listar()).thenReturn(List.of(encerrada));

        mockMvc.perform(get("/aulas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("ENCERRADA"))
                .andExpect(jsonPath("$[0].pin").value(nullValue()))
                .andExpect(jsonPath("$[0].totalPresentes").value(8))
                .andExpect(jsonPath("$[0].totalAusentes").value(2))
                .andExpect(jsonPath("$[0].taxaPresenca").value(80.0))
                .andExpect(jsonPath("$[0].nomesAusentesResumo[0]").value("Ana Clara"));
    }

    @Test
    void encerrarAulaDeveRetornarPinNuloEStatusEncerrada() throws Exception {
        DadosDetalhamentoAula encerrada = new DadosDetalhamentoAula(
                10L,
                1L,
                "1ª Eucaristia - Turma São Pedro",
                2026,
                LocalDate.of(2026, 10, 15),
                null,
                LocalDateTime.now(),
                LocalDateTime.now(),
                Aula.STATUS_ENCERRADA,
                "Aula sobre Batismo",
                10,
                7,
                3,
                70.0,
                List.of("Ana Clara", "Bruno Lima", "Carlos Souza")
        );

        when(aulaService.encerrarSessao(10L)).thenReturn(encerrada);

        mockMvc.perform(put("/aulas/10/encerrar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ENCERRADA"))
                .andExpect(jsonPath("$.pin").value(nullValue()))
                .andExpect(jsonPath("$.totalAusentes").value(3));
    }

    @Test
    void detalharFrequenciaEAjustarPresencaDevemRetornar200() throws Exception {
        DadosDetalhamentoAula resumo = new DadosDetalhamentoAula(
                10L,
                1L,
                "1ª Eucaristia - Turma São Pedro",
                2026,
                LocalDate.of(2026, 10, 15),
                null,
                LocalDateTime.now(),
                LocalDateTime.now(),
                Aula.STATUS_ENCERRADA,
                "Aula sobre Batismo",
                2,
                1,
                1,
                50.0,
                List.of("Ana Clara")
        );

        DadosFrequenciaAula frequencia = new DadosFrequenciaAula(
                resumo,
                List.of(new DadosFrequenciaAluno(2L, "Ana Clara", "AUSENTE", null, "(61) 99999-1111", "(61) 98888-2222", "Maria Clara", null)),
                List.of(new DadosFrequenciaAluno(1L, "Pedro Henrique", "PRESENTE", LocalDateTime.of(2026, 10, 15, 9, 12), "(61) 99999-3333", null, null, null))
        );

        when(aulaService.detalharFrequencia(10L)).thenReturn(frequencia);
        when(aulaService.ajustarPresenca(eq(10L), eq(2L), any(DadosAjustePresenca.class))).thenReturn(frequencia);

        mockMvc.perform(get("/aulas/10/frequencia"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ausentes[0].nomeCompleto").value("Ana Clara"))
                .andExpect(jsonPath("$.presentes[0].nomeCompleto").value("Pedro Henrique"));

        String payloadAjuste = """
                {
                    "statusPresenca": "PRESENTE",
                    "observacao": "Sem celular na sala"
                }
                """;

        mockMvc.perform(put("/aulas/10/frequencia/2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadAjuste))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aula.id").value(10));
    }
}
