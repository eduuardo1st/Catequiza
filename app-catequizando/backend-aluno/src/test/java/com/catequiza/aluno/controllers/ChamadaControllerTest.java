package com.catequiza.aluno.controllers;

import com.catequiza.aluno.config.TratadorDeErros;
import com.catequiza.aluno.domain.Aula;
import com.catequiza.aluno.domain.Catequizando;
import com.catequiza.aluno.domain.Chamada;
import com.catequiza.aluno.repositories.AulaRepository;
import com.catequiza.aluno.repositories.CatequizandoRepository;
import com.catequiza.aluno.repositories.ChamadaRepository;
import java.sql.SQLTransientConnectionException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.dao.TransientDataAccessResourceException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ChamadaController.class)
@AutoConfigureMockMvc(addFilters = false)
class ChamadaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AulaRepository aulaRepository;

    @MockBean
    private CatequizandoRepository catequizandoRepository;

    @MockBean
    private ChamadaRepository chamadaRepository;

    @Test
    void registrarPresencaComPinAtivoDeveRetornar200() throws Exception {
        Aula aula = new Aula();
        aula.setId(1L);
        aula.setData(LocalDate.now());
        aula.setPin("AB34CD");
        aula.setStatus(Aula.STATUS_AO_VIVO);
        aula.setHorarioExpiracao(LocalDateTime.now().plusHours(1));

        Catequizando aluno = new Catequizando();
        aluno.setMatricula(10L);
        aluno.setNome("Lucas Ferreira");

        when(aulaRepository.findByPin("AB34CD")).thenReturn(Optional.of(aula));
        when(catequizandoRepository.findById(10L)).thenReturn(Optional.of(aluno));
        when(chamadaRepository.findByAulaAndCatequizando(aula, aluno)).thenReturn(Optional.empty());
        when(chamadaRepository.save(any(Chamada.class))).thenAnswer(inv -> inv.getArgument(0));

        String body = """
                {
                    "pin": "ab34cd",
                    "matriculaCatequizando": 10
                }
                """;

        mockMvc.perform(post("/chamadas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andExpect(content().string("Presença registrada com sucesso!"));
    }

    @Test
    void registrarPresencaAposEncerramentoDeveRecusarComMensagemAmigavel() throws Exception {
        Aula aulaEncerrada = new Aula();
        aulaEncerrada.setId(2L);
        aulaEncerrada.setData(LocalDate.now());
        aulaEncerrada.setPin("OLD123");
        aulaEncerrada.setStatus(Aula.STATUS_ENCERRADA);
        aulaEncerrada.setEncerradoEm(LocalDateTime.now().minusMinutes(5));

        when(aulaRepository.findByPin("OLD123")).thenReturn(Optional.of(aulaEncerrada));

        String body = """
                {
                    "pin": "OLD123",
                    "matriculaCatequizando": 10
                }
                """;

        mockMvc.perform(post("/chamadas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Chamada encerrada ou PIN inválido"));
    }

    @Test
    void registrarPresencaComPinInexistenteOuVazioDeveRecusarComMensagemAmigavel() throws Exception {
        when(aulaRepository.findByPin("ZZZZZZ")).thenReturn(Optional.empty());

        String bodyInexistente = """
                {
                    "pin": "ZZZZZZ",
                    "matriculaCatequizando": 10
                }
                """;

        mockMvc.perform(post("/chamadas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyInexistente))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Chamada encerrada ou PIN inválido"));

        String bodyVazio = """
                {
                    "pin": "   ",
                    "matriculaCatequizando": 10
                }
                """;

        mockMvc.perform(post("/chamadas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyVazio))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Chamada encerrada ou PIN inválido"));
    }

    @Test
    void deveRetornar503QuandoBancoApresentarErroTransitorioDeConexao() throws Exception {
        when(aulaRepository.findByPin("AB34CD"))
                .thenThrow(new CannotGetJdbcConnectionException("Neon iniciando", new SQLTransientConnectionException("timeout")));

        String body = """
                {
                    "pin": "AB34CD",
                    "matriculaCatequizando": 10
                }
                """;

        mockMvc.perform(post("/chamadas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value(TratadorDeErros.MENSAGEM_BANCO_INDISPONIVEL));
    }

    @Test
    void deveRetornar503QuandoOcorrerTransientDataAccessException() throws Exception {
        when(aulaRepository.findByPin("XY12ZW"))
                .thenThrow(new TransientDataAccessResourceException("Conexão temporariamente indisponível"));

        String body = """
                {
                    "pin": "XY12ZW",
                    "matriculaCatequizando": 10
                }
                """;

        mockMvc.perform(post("/chamadas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value(TratadorDeErros.MENSAGEM_BANCO_INDISPONIVEL));
    }
}
