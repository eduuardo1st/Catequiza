package com.catequiza.aluno.controllers;

import com.catequiza.aluno.repositories.AulaRepository;
import com.catequiza.aluno.repositories.CatequizandoRepository;
import com.catequiza.aluno.repositories.ChamadaRepository;
import com.catequiza.aluno.repositories.FilaEsperaRepository;
import com.catequiza.aluno.security.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PingController.class)
@Import(SecurityConfig.class)
class PingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AulaRepository aulaRepository;

    @MockBean
    private CatequizandoRepository catequizandoRepository;

    @MockBean
    private ChamadaRepository chamadaRepository;

    @MockBean
    private FilaEsperaRepository filaEsperaRepository;

    @Test
    void deveRetornar200SemAutenticacaoESemInteracaoComRepositorios() throws Exception {
        mockMvc.perform(get("/ping"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));

        verifyNoInteractions(aulaRepository, catequizandoRepository, chamadaRepository, filaEsperaRepository);
    }
}
