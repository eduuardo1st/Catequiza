package com.catequiza.admin.controllers;

import com.catequiza.admin.repositories.CatequistaRepository;
import com.catequiza.admin.repositories.FilaEsperaRepository;
import com.catequiza.admin.security.SecurityConfig;
import com.catequiza.admin.security.SecurityFilter;
import com.catequiza.admin.security.TokenService;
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
@Import({SecurityConfig.class, SecurityFilter.class})
class PingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private TokenService tokenService;

    @MockBean
    private CatequistaRepository catequistaRepository;

    @MockBean
    private FilaEsperaRepository filaEsperaRepository;

    @Test
    void deveRetornar200SemAutenticacaoESemInteracaoComRepositorios() throws Exception {
        mockMvc.perform(get("/ping"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));

        verifyNoInteractions(tokenService, catequistaRepository, filaEsperaRepository);
    }
}
