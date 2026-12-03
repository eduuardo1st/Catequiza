package com.catequiza.admin.services;

import com.catequiza.admin.controllers.dto.DadosAjustePresenca;
import com.catequiza.admin.controllers.dto.DadosCadastroAula;
import com.catequiza.admin.domain.Aula;
import com.catequiza.admin.domain.Catequizando;
import com.catequiza.admin.domain.Chamada;
import com.catequiza.admin.domain.MatriculaTurma;
import com.catequiza.admin.domain.Turma;
import com.catequiza.admin.repositories.AulaRepository;
import com.catequiza.admin.repositories.CatequizandoRepository;
import com.catequiza.admin.repositories.ChamadaRepository;
import com.catequiza.admin.repositories.MatriculaTurmaRepository;
import com.catequiza.admin.repositories.TurmaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AulaServiceTest {

    @Mock
    private AulaRepository aulaRepository;

    @Mock
    private TurmaRepository turmaRepository;

    @Mock
    private MatriculaTurmaRepository matriculaTurmaRepository;

    @Mock
    private ChamadaRepository chamadaRepository;

    @Mock
    private CatequizandoRepository catequizandoRepository;

    private AulaService aulaService;
    private Turma turma;
    private Catequizando alunoPresente;
    private Catequizando alunoAusente;

    @BeforeEach
    void setup() {
        aulaService = new AulaService(
                aulaRepository,
                turmaRepository,
                matriculaTurmaRepository,
                chamadaRepository,
                catequizandoRepository
        );

        turma = new Turma();
        turma.setId(1L);
        turma.setNomeTurma("1ª Eucaristia - Turma São Pedro");
        turma.setAnoLetivo(2026);

        alunoPresente = new Catequizando();
        alunoPresente.setMatricula(101L);
        alunoPresente.setNome("Lucas Ferreira");
        alunoPresente.setTelefone("(61) 99999-0001");

        alunoAusente = new Catequizando();
        alunoAusente.setMatricula(102L);
        alunoAusente.setNome("Ana Clara Souza");
        alunoAusente.setTelefoneMae("(61) 98888-0002");
        alunoAusente.setNomeMae("Maria Souza");
    }

    @Test
    void cadastrarDeveGerarPinTemporarioUnicoEStatusAoVivo() {
        when(turmaRepository.findById(1L)).thenReturn(Optional.of(turma));
        when(aulaRepository.existsByPin(anyString())).thenReturn(false);
        when(aulaRepository.save(any(Aula.class))).thenAnswer(inv -> {
            Aula a = inv.getArgument(0);
            a.setId(50L);
            return a;
        });

        MatriculaTurma m1 = new MatriculaTurma(alunoPresente, turma, "ATIVA");
        MatriculaTurma m2 = new MatriculaTurma(alunoAusente, turma, "ATIVA");
        when(matriculaTurmaRepository.findAtivasByTurmaIdComCatequizando(1L)).thenReturn(List.of(m1, m2));

        var resultado = aulaService.cadastrar(new DadosCadastroAula(1L, LocalDate.of(2026, 11, 1), "Pai Nosso", 90));

        assertEquals(Aula.STATUS_AO_VIVO, resultado.status());
        assertNotNull(resultado.pin());
        assertEquals(6, resultado.pin().length());
        assertEquals(2, resultado.totalMatriculados());
        assertEquals(0, resultado.totalPresentes());
        assertEquals(2, resultado.totalAusentes());
    }

    @Test
    void encerrarSessaoDeveLimparPinEConsolidarAusentes() {
        Aula aula = new Aula(new DadosCadastroAula(1L, LocalDate.of(2026, 11, 1), "Batismo", 60), turma, "ZX78QP");
        aula.setId(77L);

        Chamada presencaLucas = new Chamada(aula, alunoPresente, Chamada.STATUS_PRESENTE, null);
        MatriculaTurma m1 = new MatriculaTurma(alunoPresente, turma, "ATIVA");
        MatriculaTurma m2 = new MatriculaTurma(alunoAusente, turma, "ATIVA");

        when(aulaRepository.findById(77L)).thenReturn(Optional.of(aula));
        when(aulaRepository.save(any(Aula.class))).thenAnswer(inv -> inv.getArgument(0));
        when(matriculaTurmaRepository.findAtivasByTurmaIdComCatequizando(1L)).thenReturn(List.of(m1, m2));
        when(chamadaRepository.findByAulaIdComCatequizando(77L)).thenReturn(List.of(presencaLucas));

        var resultado = aulaService.encerrarSessao(77L);

        assertNull(aula.getPin());
        assertEquals(Aula.STATUS_ENCERRADA, aula.getStatus());
        assertNotNull(aula.getEncerradoEm());
        assertNull(resultado.pin());
        assertEquals(Aula.STATUS_ENCERRADA, resultado.status());
        assertEquals(2, resultado.totalMatriculados());
        assertEquals(1, resultado.totalPresentes());
        assertEquals(1, resultado.totalAusentes());
        assertEquals(50.0, resultado.taxaPresenca());
        assertEquals(List.of("Ana Clara Souza"), resultado.nomesAusentesResumo());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Chamada>> captor = ArgumentCaptor.forClass(List.class);
        verify(chamadaRepository).saveAll(captor.capture());
        assertEquals(1, captor.getValue().size());
        assertEquals(102L, captor.getValue().get(0).getCatequizando().getMatricula());
        assertEquals(Chamada.STATUS_AUSENTE, captor.getValue().get(0).getStatusPresenca());
    }

    @Test
    void listarEDetalharFrequenciaDevemCalcularPresentesEAusentesComTelefoneResponsavel() {
        Aula aula = new Aula();
        aula.setId(88L);
        aula.setTurma(turma);
        aula.setData(LocalDate.of(2026, 10, 20));
        aula.setDescricaoConteudo("Eucaristia");
        aula.setStatus(Aula.STATUS_ENCERRADA);
        aula.setPin(null);
        aula.setEncerradoEm(LocalDateTime.of(2026, 10, 20, 11, 0));

        Chamada presencaLucas = new Chamada(aula, alunoPresente, Chamada.STATUS_PRESENTE, null);
        MatriculaTurma m1 = new MatriculaTurma(alunoPresente, turma, "ATIVA");
        MatriculaTurma m2 = new MatriculaTurma(alunoAusente, turma, "ATIVA");

        when(aulaRepository.findAllComTurmaOrdenadas()).thenReturn(List.of(aula));
        when(matriculaTurmaRepository.findAllAtivasComCatequizandoETurma()).thenReturn(List.of(m1, m2));
        when(chamadaRepository.findAllComCatequizandoEAula()).thenReturn(List.of(presencaLucas));

        var lista = aulaService.listar();
        assertEquals(1, lista.size());
        assertEquals(2, lista.get(0).totalMatriculados());
        assertEquals(1, lista.get(0).totalPresentes());
        assertEquals(1, lista.get(0).totalAusentes());
        assertNull(lista.get(0).pin());

        when(aulaRepository.findById(88L)).thenReturn(Optional.of(aula));
        when(matriculaTurmaRepository.findAtivasByTurmaIdComCatequizando(1L)).thenReturn(List.of(m1, m2));
        when(chamadaRepository.findByAulaIdComCatequizando(88L)).thenReturn(List.of(presencaLucas));

        var detalhe = aulaService.detalharFrequencia(88L);
        assertEquals(1, detalhe.presentes().size());
        assertEquals(1, detalhe.ausentes().size());
        assertEquals("Ana Clara Souza", detalhe.ausentes().get(0).nomeCompleto());
        assertEquals("(61) 98888-0002", detalhe.ausentes().get(0).telefoneResponsavel());
        assertEquals("Maria Souza", detalhe.ausentes().get(0).nomeResponsavel());
    }

    @Test
    void ajustarPresencaDeveMarcarAusenteComoPresenteERecalcularTotais() {
        Aula aula = new Aula();
        aula.setId(90L);
        aula.setTurma(turma);
        aula.setData(LocalDate.of(2026, 10, 22));
        aula.setStatus(Aula.STATUS_ENCERRADA);
        aula.setPin(null);

        Chamada presencaLucas = new Chamada(aula, alunoPresente, Chamada.STATUS_PRESENTE, null);
        Chamada presencaAnaAtualizada = new Chamada(aula, alunoAusente, Chamada.STATUS_PRESENTE, "Sem celular");
        MatriculaTurma m1 = new MatriculaTurma(alunoPresente, turma, "ATIVA");
        MatriculaTurma m2 = new MatriculaTurma(alunoAusente, turma, "ATIVA");

        when(aulaRepository.findById(90L)).thenReturn(Optional.of(aula));
        when(catequizandoRepository.findById(102L)).thenReturn(Optional.of(alunoAusente));
        when(chamadaRepository.findByAulaIdAndCatequizandoMatricula(90L, 102L)).thenReturn(Optional.empty());
        when(chamadaRepository.saveAndFlush(any(Chamada.class))).thenReturn(presencaAnaAtualizada);
        when(matriculaTurmaRepository.findAtivasByTurmaIdComCatequizando(1L)).thenReturn(List.of(m1, m2));
        when(chamadaRepository.findByAulaIdComCatequizando(90L)).thenReturn(List.of(presencaLucas, presencaAnaAtualizada));

        var resultado = aulaService.ajustarPresenca(90L, 102L, new DadosAjustePresenca("PRESENTE", true, "Sem celular"));

        assertEquals(2, resultado.aula().totalPresentes());
        assertEquals(0, resultado.aula().totalAusentes());
        assertEquals(100.0, resultado.aula().taxaPresenca());
        assertTrue(resultado.ausentes().isEmpty());
    }
}
