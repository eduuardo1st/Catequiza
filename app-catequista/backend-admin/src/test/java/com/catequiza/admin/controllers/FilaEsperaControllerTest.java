package com.catequiza.admin.controllers;

import com.catequiza.admin.domain.Catequizando;
import com.catequiza.admin.domain.FilaEspera;
import com.catequiza.admin.domain.MatriculaTurma;
import com.catequiza.admin.domain.Turma;
import com.catequiza.admin.repositories.CatequistaRepository;
import com.catequiza.admin.repositories.CatequizandoRepository;
import com.catequiza.admin.repositories.FilaEsperaRepository;
import com.catequiza.admin.repositories.MatriculaTurmaRepository;
import com.catequiza.admin.repositories.TurmaRepository;
import com.catequiza.admin.security.TokenService;
import com.catequiza.admin.services.FilaEsperaService;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(FilaEsperaController.class)
@Import(FilaEsperaService.class)
@AutoConfigureMockMvc(addFilters = false)
class FilaEsperaControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FilaEsperaRepository filaEsperaRepository;

    @MockBean
    private CatequizandoRepository catequizandoRepository;

    @MockBean
    private TurmaRepository turmaRepository;

    @MockBean
    private MatriculaTurmaRepository matriculaTurmaRepository;

    @MockBean
    private TokenService tokenService;

    @MockBean
    private CatequistaRepository catequistaRepository;

    @Test
    void listarFilaEsperaDeveRetornar200() throws Exception {
        when(filaEsperaRepository.findAllByOrderByCriadoEmAscIdAsc()).thenReturn(List.of());

        mockMvc.perform(get("/fila-espera"))
                .andExpect(status().isOk());
    }

    @Test
    void aprovarEAlocarDeveCriarCatequizandoEMatriculaPreservandoDados() throws Exception {
        FilaEspera fila = new FilaEspera();
        fila.setId(10L);
        fila.setNomeCompleto("Pedro Augusto Martins");
        fila.setDataNascimento(LocalDate.of(2015, 3, 20));
        fila.setEmail("pedro@email.com");
        fila.setTelefoneWhatsapp("(61) 99999-0000");
        fila.setNomeMae("Lucia Martins");
        fila.setBatizado(true);
        fila.setUrlCertidaoBatismo("https://storage.tally.so/batismo.png");
        fila.setStatus("PENDENTE");
        fila.setDataSolicitacao(LocalDate.now());
        fila.setCriadoEm(LocalDateTime.now());

        Turma turma = new Turma();
        turma.setId(3L);
        turma.setNomeTurma("1ª Eucaristia - Turma São Pedro");

        when(filaEsperaRepository.findById(10L)).thenReturn(Optional.of(fila));
        when(turmaRepository.findById(3L)).thenReturn(Optional.of(turma));
        when(catequizandoRepository.save(any(Catequizando.class))).thenAnswer(inv -> {
            Catequizando c = inv.getArgument(0);
            c.setMatricula(99L);
            return c;
        });
        when(matriculaTurmaRepository.existsByCatequizandoMatriculaAndTurmaIdAndStatusMatricula(99L, 3L, "ATIVA"))
                .thenReturn(false);

        mockMvc.perform(post("/fila-espera/10/aprovar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "idTurma": 3,
                                    "observacoesInternas": "Certidão conferida na secretaria."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ALOCADO"))
                .andExpect(jsonPath("$.matriculaCatequizando").value(99))
                .andExpect(jsonPath("$.turmaAlocadaId").value(3))
                .andExpect(jsonPath("$.observacoesInternas").value("Certidão conferida na secretaria."));

        verify(matriculaTurmaRepository).save(any(MatriculaTurma.class));
    }

    @Test
    void atualizarObservacoesDeveRetornar200() throws Exception {
        FilaEspera fila = new FilaEspera();
        fila.setId(7L);
        fila.setNomeCompleto("Ana Clara");
        fila.setStatus("PENDENTE");
        fila.setDataSolicitacao(LocalDate.now());
        fila.setCriadoEm(LocalDateTime.now());

        when(filaEsperaRepository.findById(7L)).thenReturn(Optional.of(fila));

        mockMvc.perform(patch("/fila-espera/7/observacoes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "observacoesInternas": "Mãe pediu turma no sábado de manhã." }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.observacoesInternas").value("Mãe pediu turma no sábado de manhã."));
    }

    @Test
    void rejeitarInscricaoDeveRetornar200() throws Exception {
        FilaEspera fila = new FilaEspera();
        fila.setId(8L);
        fila.setNomeCompleto("Lucas Teste");
        fila.setStatus("PENDENTE");
        fila.setDataSolicitacao(LocalDate.now());
        fila.setCriadoEm(LocalDateTime.now());

        when(filaEsperaRepository.findById(8L)).thenReturn(Optional.of(fila));

        mockMvc.perform(post("/fila-espera/8/rejeitar")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "observacoesInternas": "Inscrição duplicada." }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJEITADO"));
    }
}
