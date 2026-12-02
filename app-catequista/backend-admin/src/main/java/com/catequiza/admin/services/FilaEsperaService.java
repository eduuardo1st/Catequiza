package com.catequiza.admin.services;

import com.catequiza.admin.controllers.dto.DadosAprovacaoFila;
import com.catequiza.admin.controllers.dto.DadosAtualizacaoFila;
import com.catequiza.admin.controllers.dto.DadosCadastroFila;
import com.catequiza.admin.controllers.dto.DadosDetalhamentoFila;
import com.catequiza.admin.controllers.dto.DadosObservacoesFila;
import com.catequiza.admin.controllers.dto.DadosRejeicaoFila;
import com.catequiza.admin.domain.Catequizando;
import com.catequiza.admin.domain.FilaEspera;
import com.catequiza.admin.domain.MatriculaTurma;
import com.catequiza.admin.repositories.CatequizandoRepository;
import com.catequiza.admin.repositories.FilaEsperaRepository;
import com.catequiza.admin.repositories.MatriculaTurmaRepository;
import com.catequiza.admin.repositories.TurmaRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class FilaEsperaService {

    private final FilaEsperaRepository filaEsperaRepository;
    private final CatequizandoRepository catequizandoRepository;
    private final TurmaRepository turmaRepository;
    private final MatriculaTurmaRepository matriculaTurmaRepository;

    public FilaEsperaService(
            FilaEsperaRepository filaEsperaRepository,
            CatequizandoRepository catequizandoRepository,
            TurmaRepository turmaRepository,
            MatriculaTurmaRepository matriculaTurmaRepository
    ) {
        this.filaEsperaRepository = filaEsperaRepository;
        this.catequizandoRepository = catequizandoRepository;
        this.turmaRepository = turmaRepository;
        this.matriculaTurmaRepository = matriculaTurmaRepository;
    }

    public List<DadosDetalhamentoFila> listar(
            String status,
            String busca,
            Boolean batizado,
            Boolean primeiraComunhao,
            String ordem
    ) {
        List<FilaEspera> registros = "desc".equalsIgnoreCase(ordem)
                ? filaEsperaRepository.findAllByOrderByCriadoEmDescIdDesc()
                : filaEsperaRepository.findAllByOrderByCriadoEmAscIdAsc();

        String termo = busca != null ? busca.trim().toLowerCase(Locale.ROOT) : "";

        return registros.stream()
                .filter(f -> correspondeStatus(f.getStatus(), status))
                .filter(f -> batizado == null || Boolean.TRUE.equals(f.getBatizado()) == batizado)
                .filter(f -> primeiraComunhao == null || Boolean.TRUE.equals(f.getPrimeiraComunhao()) == primeiraComunhao)
                .filter(f -> correspondeBusca(f, termo))
                .map(DadosDetalhamentoFila::new)
                .toList();
    }

    public DadosDetalhamentoFila detalhar(Long id) {
        FilaEspera fila = filaEsperaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Solicitação da fila não encontrada com ID " + id));
        return new DadosDetalhamentoFila(fila);
    }

    @Transactional
    public DadosDetalhamentoFila cadastrar(DadosCadastroFila dados) {
        FilaEspera fila;
        if (dados.matriculaCatequizando() != null) {
            Catequizando catequizando = catequizandoRepository.findById(dados.matriculaCatequizando())
                    .orElseThrow(() -> new EntityNotFoundException("Catequizando não encontrado com matrícula " + dados.matriculaCatequizando()));
            String sacramento = dados.sacramentoDesejado() != null && !dados.sacramentoDesejado().isBlank()
                    ? dados.sacramentoDesejado()
                    : inferirSacramento(dados.batizado(), dados.primeiraComunhao());
            fila = new FilaEspera(catequizando, sacramento);
        } else {
            if (dados.nomeCompleto() == null || dados.nomeCompleto().isBlank()) {
                throw new IllegalArgumentException("Informe o nome completo do catequizando ou selecione uma matrícula existente.");
            }
            fila = new FilaEspera();
            fila.setStatus("PENDENTE");
            fila.setDataSolicitacao(LocalDate.now());
            fila.setCriadoEm(LocalDateTime.now());
            fila.setSacramentoDesejado(
                    dados.sacramentoDesejado() != null && !dados.sacramentoDesejado().isBlank()
                            ? dados.sacramentoDesejado()
                            : inferirSacramento(dados.batizado(), dados.primeiraComunhao())
            );
        }

        if (dados.nomeCompleto() != null && !dados.nomeCompleto().isBlank()) fila.setNomeCompleto(dados.nomeCompleto().trim());
        if (dados.dataNascimento() != null) fila.setDataNascimento(dados.dataNascimento());
        if (dados.cep() != null) fila.setCep(normalizarTexto(dados.cep()));
        if (dados.enderecoCompleto() != null) fila.setEnderecoCompleto(normalizarTexto(dados.enderecoCompleto()));
        if (dados.email() != null) fila.setEmail(normalizarTexto(dados.email()));
        if (dados.telefoneWhatsapp() != null) fila.setTelefoneWhatsapp(normalizarTexto(dados.telefoneWhatsapp()));
        if (dados.nomePai() != null) fila.setNomePai(normalizarTexto(dados.nomePai()));
        if (dados.estadoCivilPai() != null) fila.setEstadoCivilPai(normalizarTexto(dados.estadoCivilPai()));
        if (dados.telefonePai() != null) fila.setTelefonePai(normalizarTexto(dados.telefonePai()));
        if (dados.nomeMae() != null) fila.setNomeMae(normalizarTexto(dados.nomeMae()));
        if (dados.estadoCivilMae() != null) fila.setEstadoCivilMae(normalizarTexto(dados.estadoCivilMae()));
        if (dados.telefoneMae() != null) fila.setTelefoneMae(normalizarTexto(dados.telefoneMae()));
        if (dados.batizado() != null) fila.setBatizado(dados.batizado());
        if (dados.urlCertidaoBatismo() != null) fila.setUrlCertidaoBatismo(normalizarTexto(dados.urlCertidaoBatismo()));
        if (dados.primeiraComunhao() != null) fila.setPrimeiraComunhao(dados.primeiraComunhao());
        if (dados.urlComprovanteComunhao() != null) fila.setUrlComprovanteComunhao(normalizarTexto(dados.urlComprovanteComunhao()));
        if (dados.observacoesInternas() != null) fila.setObservacoesInternas(normalizarTexto(dados.observacoesInternas()));

        filaEsperaRepository.save(fila);
        return new DadosDetalhamentoFila(fila);
    }

    @Transactional
    public DadosDetalhamentoFila atualizar(DadosAtualizacaoFila dados) {
        FilaEspera fila = filaEsperaRepository.findById(dados.id())
                .orElseThrow(() -> new EntityNotFoundException("Solicitação da fila não encontrada com ID " + dados.id()));
        fila.atualizarStatus(dados);
        return new DadosDetalhamentoFila(fila);
    }

    @Transactional
    public DadosDetalhamentoFila atualizarObservacoes(Long id, DadosObservacoesFila dados) {
        FilaEspera fila = filaEsperaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Solicitação da fila não encontrada com ID " + id));
        fila.setObservacoesInternas(dados != null ? normalizarTexto(dados.observacoesInternas()) : null);
        return new DadosDetalhamentoFila(fila);
    }

    @Transactional
    public DadosDetalhamentoFila aprovarEAlocar(Long id, DadosAprovacaoFila dados) {
        FilaEspera fila = filaEsperaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Solicitação da fila não encontrada com ID " + id));

        var turma = turmaRepository.findById(dados.idTurma())
                .orElseThrow(() -> new EntityNotFoundException("Turma não encontrada com ID " + dados.idTurma()));

        if (dados.observacoesInternas() != null) {
            fila.setObservacoesInternas(normalizarTexto(dados.observacoesInternas()));
        }

        Catequizando catequizando = fila.getCatequizando();
        if (catequizando == null) {
            catequizando = new Catequizando();
            String nome = fila.getNomeCompleto() != null && !fila.getNomeCompleto().isBlank()
                    ? fila.getNomeCompleto()
                    : "Catequizando #" + fila.getId();
            catequizando.setNome(nome);
            catequizando.preencherDadosDaFila(fila);
            catequizando = catequizandoRepository.save(catequizando);
            fila.setCatequizando(catequizando);
        } else {
            catequizando.preencherDadosDaFila(fila);
        }

        boolean jaMatriculado = matriculaTurmaRepository
                .existsByCatequizandoMatriculaAndTurmaIdAndStatusMatricula(catequizando.getMatricula(), turma.getId(), "ATIVA");
        if (!jaMatriculado) {
            MatriculaTurma matricula = new MatriculaTurma(catequizando, turma, "ATIVA");
            matriculaTurmaRepository.save(matricula);
        }

        fila.setTurmaAlocada(turma);
        fila.setStatus("ALOCADO");

        return new DadosDetalhamentoFila(fila);
    }

    @Transactional
    public DadosDetalhamentoFila rejeitar(Long id, DadosRejeicaoFila dados) {
        FilaEspera fila = filaEsperaRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Solicitação da fila não encontrada com ID " + id));

        if (dados != null && dados.observacoesInternas() != null) {
            fila.setObservacoesInternas(normalizarTexto(dados.observacoesInternas()));
        }

        fila.setStatus("REJEITADO");
        return new DadosDetalhamentoFila(fila);
    }

    @Transactional
    public void excluir(Long id) {
        filaEsperaRepository.deleteById(id);
    }

    private boolean correspondeStatus(String statusAtual, String filtro) {
        if (filtro == null || filtro.isBlank() || "TODOS".equalsIgnoreCase(filtro)) {
            return true;
        }
        String atual = statusAtual != null ? statusAtual.toUpperCase(Locale.ROOT) : "";
        String desejado = filtro.toUpperCase(Locale.ROOT);
        if ("PENDENTE".equals(desejado)) {
            return atual.equals("PENDENTE") || atual.equals("AGUARDANDO") || atual.equals("CHAMADO") || atual.equals("EM_ANALISE");
        }
        if ("ALOCADO".equals(desejado) || "APROVADO".equals(desejado)) {
            return atual.equals("ALOCADO") || atual.equals("APROVADO") || atual.equals("MATRICULADO") || atual.equals("CONCLUIDA");
        }
        if ("REJEITADO".equals(desejado) || "RECUSADO".equals(desejado)) {
            return atual.equals("REJEITADO") || atual.equals("RECUSADO") || atual.equals("CANCELADO") || atual.equals("CANCELADA");
        }
        return atual.equals(desejado);
    }

    private boolean correspondeBusca(FilaEspera f, String termo) {
        if (termo.isEmpty()) {
            return true;
        }
        return contem(f.getNomeCompleto(), termo)
                || (f.getCatequizando() != null && contem(f.getCatequizando().getNome(), termo))
                || contem(f.getNomePai(), termo)
                || contem(f.getNomeMae(), termo)
                || contem(f.getEmail(), termo)
                || contem(f.getTelefoneWhatsapp(), termo)
                || contem(f.getTelefonePai(), termo)
                || contem(f.getTelefoneMae(), termo)
                || contem(f.getSacramentoDesejado(), termo);
    }

    private boolean contem(String valor, String termo) {
        return valor != null && valor.toLowerCase(Locale.ROOT).contains(termo);
    }

    private String normalizarTexto(String valor) {
        if (valor == null) {
            return null;
        }
        String trimmed = valor.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String inferirSacramento(Boolean batizado, Boolean primeiraComunhao) {
        if (Boolean.TRUE.equals(batizado) && Boolean.TRUE.equals(primeiraComunhao)) {
            return "Crisma";
        }
        if (Boolean.TRUE.equals(batizado)) {
            return "1ª Eucaristia";
        }
        return "Batismo / 1ª Eucaristia";
    }
}
