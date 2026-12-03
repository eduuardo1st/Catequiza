package com.catequiza.admin.services;

import com.catequiza.admin.controllers.dto.DadosAjustePresenca;
import com.catequiza.admin.controllers.dto.DadosAtualizacaoAula;
import com.catequiza.admin.controllers.dto.DadosCadastroAula;
import com.catequiza.admin.controllers.dto.DadosDetalhamentoAula;
import com.catequiza.admin.controllers.dto.DadosFrequenciaAluno;
import com.catequiza.admin.controllers.dto.DadosFrequenciaAula;
import com.catequiza.admin.domain.Aula;
import com.catequiza.admin.domain.Catequizando;
import com.catequiza.admin.domain.Chamada;
import com.catequiza.admin.domain.MatriculaTurma;
import com.catequiza.admin.repositories.AulaRepository;
import com.catequiza.admin.repositories.CatequizandoRepository;
import com.catequiza.admin.repositories.ChamadaRepository;
import com.catequiza.admin.repositories.MatriculaTurmaRepository;
import com.catequiza.admin.repositories.TurmaRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AulaService {

    private static final String CARACTERES_PIN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int TAMANHO_PIN = 6;
    private static final int LIMITE_RESUMO_AUSENTES = 3;

    private final SecureRandom secureRandom = new SecureRandom();
    private final AulaRepository aulaRepository;
    private final TurmaRepository turmaRepository;
    private final MatriculaTurmaRepository matriculaTurmaRepository;
    private final ChamadaRepository chamadaRepository;
    private final CatequizandoRepository catequizandoRepository;

    public AulaService(
            AulaRepository aulaRepository,
            TurmaRepository turmaRepository,
            MatriculaTurmaRepository matriculaTurmaRepository,
            ChamadaRepository chamadaRepository,
            CatequizandoRepository catequizandoRepository
    ) {
        this.aulaRepository = aulaRepository;
        this.turmaRepository = turmaRepository;
        this.matriculaTurmaRepository = matriculaTurmaRepository;
        this.chamadaRepository = chamadaRepository;
        this.catequizandoRepository = catequizandoRepository;
    }

    @Transactional
    public DadosDetalhamentoAula cadastrar(DadosCadastroAula dados) {
        var turma = turmaRepository.findById(dados.idTurma())
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada com ID " + dados.idTurma()));

        var aula = new Aula(dados, turma, gerarPinTemporarioUnico());
        aulaRepository.save(aula);

        List<Catequizando> matriculados = matriculaTurmaRepository
                .findAtivasByTurmaIdComCatequizando(turma.getId())
                .stream()
                .map(MatriculaTurma::getCatequizando)
                .toList();

        return montarResumoAula(aula, matriculados, List.of());
    }

    @Transactional
    public List<DadosDetalhamentoAula> listar() {
        List<Aula> aulas = aulaRepository.findAllComTurmaOrdenadas();
        if (aulas.isEmpty()) {
            return List.of();
        }

        List<MatriculaTurma> matriculasAtivas = matriculaTurmaRepository.findAllAtivasComCatequizandoETurma();
        List<Chamada> chamadas = chamadaRepository.findAllComCatequizandoEAula();

        Map<Long, List<Catequizando>> alunosPorTurma = new HashMap<>();
        for (MatriculaTurma m : matriculasAtivas) {
            if (m.getTurma() != null && m.getCatequizando() != null) {
                alunosPorTurma
                        .computeIfAbsent(m.getTurma().getId(), k -> new ArrayList<>())
                        .add(m.getCatequizando());
            }
        }

        Map<Long, List<Chamada>> chamadasPorAula = new HashMap<>();
        for (Chamada c : chamadas) {
            if (c.getAula() != null) {
                chamadasPorAula
                        .computeIfAbsent(c.getAula().getId(), k -> new ArrayList<>())
                        .add(c);
            }
        }

        List<DadosDetalhamentoAula> resultado = new ArrayList<>(aulas.size());
        for (Aula aula : aulas) {
            aula.encerrarPorExpiracaoSeNecessario();
            Long turmaId = aula.getTurma() != null ? aula.getTurma().getId() : null;
            List<Catequizando> matriculados = turmaId != null
                    ? alunosPorTurma.getOrDefault(turmaId, List.of())
                    : List.of();
            List<Chamada> chamadasDaAula = chamadasPorAula.getOrDefault(aula.getId(), List.of());
            resultado.add(montarResumoAula(aula, matriculados, chamadasDaAula));
        }
        return resultado;
    }

    @Transactional
    public DadosDetalhamentoAula detalhar(Long id) {
        var aula = buscarAulaOuFalhar(id);
        aula.encerrarPorExpiracaoSeNecessario();
        return montarResumoIndividual(aula);
    }

    @Transactional
    public DadosFrequenciaAula detalharFrequencia(Long id) {
        var aula = buscarAulaOuFalhar(id);
        aula.encerrarPorExpiracaoSeNecessario();

        List<Catequizando> matriculados = aula.getTurma() != null
                ? matriculaTurmaRepository.findAtivasByTurmaIdComCatequizando(aula.getTurma().getId())
                        .stream()
                        .map(MatriculaTurma::getCatequizando)
                        .toList()
                : List.of();

        List<Chamada> chamadasDaAula = chamadaRepository.findByAulaIdComCatequizando(aula.getId());
        return montarFrequenciaDetalhada(aula, matriculados, chamadasDaAula);
    }

    @Transactional
    public DadosDetalhamentoAula atualizar(DadosAtualizacaoAula dados) {
        var aula = buscarAulaOuFalhar(dados.id());
        boolean solicitarEncerramento = dados.status() != null
                && Aula.STATUS_ENCERRADA.equalsIgnoreCase(dados.status().trim());

        aula.atualizarInformacoes(dados);
        if (solicitarEncerramento) {
            consolidarAusenciasAoEncerrar(aula);
        }
        aulaRepository.save(aula);
        return montarResumoIndividual(aula);
    }

    @Transactional
    public DadosDetalhamentoAula encerrarSessao(Long id) {
        var aula = buscarAulaOuFalhar(id);
        aula.encerrarSessao();
        aulaRepository.save(aula);
        consolidarAusenciasAoEncerrar(aula);
        return montarResumoIndividual(aula);
    }

    @Transactional
    public DadosFrequenciaAula ajustarPresenca(Long aulaId, Long catequizandoId, DadosAjustePresenca dados) {
        var aula = buscarAulaOuFalhar(aulaId);
        var catequizando = catequizandoRepository.findById(catequizandoId)
                .orElseThrow(() -> new EntityNotFoundException("Catequizando não encontrado com matrícula " + catequizandoId));

        String statusDestino = resolverStatusDestino(dados);
        var existente = chamadaRepository.findByAulaIdAndCatequizandoMatricula(aulaId, catequizandoId);

        Chamada chamada;
        if (existente.isPresent()) {
            chamada = existente.get();
            chamada.aplicarPresenca(statusDestino, dados != null ? dados.observacao() : null);
        } else {
            chamada = new Chamada(aula, catequizando, statusDestino, dados != null ? dados.observacao() : null);
        }

        chamadaRepository.saveAndFlush(chamada);
        return detalharFrequencia(aulaId);
    }

    @Transactional
    public void excluir(Long id) {
        if (!aulaRepository.existsById(id)) {
            throw new EntityNotFoundException("Aula não encontrada com ID " + id);
        }
        aulaRepository.deleteById(id);
    }

    private Aula buscarAulaOuFalhar(Long id) {
        return aulaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Aula não encontrada com ID " + id));
    }

    private void consolidarAusenciasAoEncerrar(Aula aula) {
        if (aula.getTurma() == null) {
            return;
        }
        List<Catequizando> matriculados = matriculaTurmaRepository
                .findAtivasByTurmaIdComCatequizando(aula.getTurma().getId())
                .stream()
                .map(MatriculaTurma::getCatequizando)
                .toList();

        if (matriculados.isEmpty()) {
            return;
        }

        List<Chamada> existentes = chamadaRepository.findByAulaIdComCatequizando(aula.getId());
        Set<Long> jaRegistrados = existentes.stream()
                .filter(c -> c.getCatequizando() != null)
                .map(c -> c.getCatequizando().getMatricula())
                .collect(Collectors.toSet());

        List<Chamada> novasAusencias = new ArrayList<>();
        for (Catequizando aluno : matriculados) {
            if (!jaRegistrados.contains(aluno.getMatricula())) {
                novasAusencias.add(new Chamada(aula, aluno, Chamada.STATUS_AUSENTE, null));
            }
        }
        if (!novasAusencias.isEmpty()) {
            chamadaRepository.saveAll(novasAusencias);
        }
    }

    private DadosDetalhamentoAula montarResumoIndividual(Aula aula) {
        List<Catequizando> matriculados = aula.getTurma() != null
                ? matriculaTurmaRepository.findAtivasByTurmaIdComCatequizando(aula.getTurma().getId())
                        .stream()
                        .map(MatriculaTurma::getCatequizando)
                        .toList()
                : List.of();
        List<Chamada> chamadas = chamadaRepository.findByAulaIdComCatequizando(aula.getId());
        return montarResumoAula(aula, matriculados, chamadas);
    }

    private DadosDetalhamentoAula montarResumoAula(
            Aula aula,
            List<Catequizando> matriculados,
            List<Chamada> chamadasDaAula
    ) {
        DadosFrequenciaAula detalhe = montarFrequenciaDetalhada(aula, matriculados, chamadasDaAula);
        return detalhe.aula();
    }

    private DadosFrequenciaAula montarFrequenciaDetalhada(
            Aula aula,
            List<Catequizando> matriculados,
            List<Chamada> chamadasDaAula
    ) {
        Map<Long, Catequizando> alunosUnicos = new LinkedHashMap<>();
        for (Catequizando c : matriculados) {
            if (c != null && c.getMatricula() != null) {
                alunosUnicos.putIfAbsent(c.getMatricula(), c);
            }
        }

        Map<Long, Chamada> chamadaPorAluno = new HashMap<>();
        for (Chamada ch : chamadasDaAula) {
            if (ch.getCatequizando() != null && ch.getCatequizando().getMatricula() != null) {
                Long mat = ch.getCatequizando().getMatricula();
                chamadaPorAluno.put(mat, ch);
                alunosUnicos.putIfAbsent(mat, ch.getCatequizando());
            }
        }

        List<DadosFrequenciaAluno> presentes = new ArrayList<>();
        List<DadosFrequenciaAluno> ausentes = new ArrayList<>();

        for (Catequizando aluno : alunosUnicos.values()) {
            Chamada registro = chamadaPorAluno.get(aluno.getMatricula());
            boolean estaPresente = registro != null && (Boolean.TRUE.equals(registro.getPresente())
                    || Chamada.STATUS_PRESENTE.equalsIgnoreCase(registro.getStatusPresenca()));

            String statusPresenca;
            if (estaPresente) {
                statusPresenca = Chamada.STATUS_PRESENTE;
            } else if (registro != null && Chamada.STATUS_JUSTIFICADA.equalsIgnoreCase(registro.getStatusPresenca())) {
                statusPresenca = Chamada.STATUS_JUSTIFICADA;
            } else {
                statusPresenca = Chamada.STATUS_AUSENTE;
            }

            String telefoneResponsavel = resolverTelefoneResponsavel(aluno);
            String nomeResponsavel = resolverNomeResponsavel(aluno);

            DadosFrequenciaAluno item = new DadosFrequenciaAluno(
                    aluno.getMatricula(),
                    aluno.getNome(),
                    statusPresenca,
                    registro != null ? registro.getRegistradoEm() : null,
                    aluno.getTelefone(),
                    telefoneResponsavel,
                    nomeResponsavel,
                    registro != null ? registro.getObservacao() : null
            );

            if (estaPresente) {
                presentes.add(item);
            } else {
                ausentes.add(item);
            }
        }

        Comparator<DadosFrequenciaAluno> porNome = Comparator.comparing(
                a -> a.nomeCompleto() != null ? a.nomeCompleto().toLowerCase() : ""
        );
        presentes.sort(porNome);
        ausentes.sort(porNome);

        int totalMatriculados = alunosUnicos.size();
        int totalPresentes = presentes.size();
        int totalAusentes = ausentes.size();
        double taxaPresenca = totalMatriculados > 0
                ? Math.round((totalPresentes * 1000.0) / totalMatriculados) / 10.0
                : 0.0;

        List<String> nomesAusentesResumo = ausentes.stream()
                .map(DadosFrequenciaAluno::nomeCompleto)
                .filter(n -> n != null && !n.isBlank())
                .limit(LIMITE_RESUMO_AUSENTES)
                .toList();

        boolean aoVivo = aula.isAoVivo();
        DadosDetalhamentoAula resumo = new DadosDetalhamentoAula(
                aula.getId(),
                aula.getTurma() != null ? aula.getTurma().getId() : null,
                aula.getTurma() != null ? aula.getTurma().getNomeTurma() : null,
                aula.getTurma() != null ? aula.getTurma().getAnoLetivo() : null,
                aula.getData(),
                aoVivo ? aula.getPin() : null,
                aula.getHorarioExpiracao(),
                aula.getEncerradoEm(),
                aoVivo ? Aula.STATUS_AO_VIVO : Aula.STATUS_ENCERRADA,
                aula.getDescricaoConteudo(),
                totalMatriculados,
                totalPresentes,
                totalAusentes,
                taxaPresenca,
                nomesAusentesResumo
        );

        return new DadosFrequenciaAula(resumo, ausentes, presentes);
    }

    private String resolverStatusDestino(DadosAjustePresenca dados) {
        if (dados == null) {
            throw new IllegalArgumentException("Informe o status de presença desejado.");
        }
        if (dados.statusPresenca() != null && !dados.statusPresenca().isBlank()) {
            String normalizado = dados.statusPresenca().trim().toUpperCase();
            if (Chamada.STATUS_PRESENTE.equals(normalizado)
                    || Chamada.STATUS_AUSENTE.equals(normalizado)
                    || Chamada.STATUS_JUSTIFICADA.equals(normalizado)) {
                return normalizado;
            }
            throw new IllegalArgumentException("Status de presença inválido: " + dados.statusPresenca());
        }
        if (dados.presente() != null) {
            return Boolean.TRUE.equals(dados.presente()) ? Chamada.STATUS_PRESENTE : Chamada.STATUS_AUSENTE;
        }
        throw new IllegalArgumentException("Informe o status de presença desejado.");
    }

    private String resolverTelefoneResponsavel(Catequizando aluno) {
        if (aluno.getTelefoneMae() != null && !aluno.getTelefoneMae().isBlank()) {
            return aluno.getTelefoneMae();
        }
        if (aluno.getTelefonePai() != null && !aluno.getTelefonePai().isBlank()) {
            return aluno.getTelefonePai();
        }
        return null;
    }

    private String resolverNomeResponsavel(Catequizando aluno) {
        if (aluno.getTelefoneMae() != null && !aluno.getTelefoneMae().isBlank()) {
            return aluno.getNomeMae() != null && !aluno.getNomeMae().isBlank() ? aluno.getNomeMae() : "Mãe";
        }
        if (aluno.getTelefonePai() != null && !aluno.getTelefonePai().isBlank()) {
            return aluno.getNomePai() != null && !aluno.getNomePai().isBlank() ? aluno.getNomePai() : "Pai";
        }
        return null;
    }

    private String gerarPinTemporarioUnico() {
        for (int tentativa = 0; tentativa < 30; tentativa++) {
            StringBuilder sb = new StringBuilder(TAMANHO_PIN);
            for (int i = 0; i < TAMANHO_PIN; i++) {
                sb.append(CARACTERES_PIN.charAt(secureRandom.nextInt(CARACTERES_PIN.length())));
            }
            String candidato = sb.toString();
            if (!aulaRepository.existsByPin(candidato)) {
                return candidato;
            }
        }
        return UUID.randomUUID().toString().replace("-", "").substring(0, TAMANHO_PIN).toUpperCase();
    }
}
