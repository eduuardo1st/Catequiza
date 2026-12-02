package com.catequiza.admin.domain;

import com.catequiza.admin.controllers.dto.DadosAtualizacaoFila;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "fila_espera")
public class FilaEspera {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "catequizando_matricula")
    private Catequizando catequizando;

    @ManyToOne
    @JoinColumn(name = "turma_alocada_id")
    private Turma turmaAlocada;

    @Column(name = "sacramento_desejado")
    private String sacramentoDesejado;

    @Column(name = "data_solicitacao", nullable = false)
    private LocalDate dataSolicitacao;

    @Column(name = "status", nullable = false)
    private String status;

    @Column(name = "tally_response_id", unique = true)
    private String tallyResponseId;

    @Column(name = "data_envio_tally")
    private LocalDateTime dataEnvioTally;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm;

    @Column(name = "nome_completo")
    private String nomeCompleto;

    @Column(name = "data_nascimento")
    private LocalDate dataNascimento;

    @Column(name = "cep")
    private String cep;

    @Column(name = "endereco_completo")
    private String enderecoCompleto;

    @Column(name = "email")
    private String email;

    @Column(name = "telefone_whatsapp")
    private String telefoneWhatsapp;

    @Column(name = "nome_pai")
    private String nomePai;

    @Column(name = "estado_civil_pai")
    private String estadoCivilPai;

    @Column(name = "telefone_pai")
    private String telefonePai;

    @Column(name = "nome_mae")
    private String nomeMae;

    @Column(name = "estado_civil_mae")
    private String estadoCivilMae;

    @Column(name = "telefone_mae")
    private String telefoneMae;

    @Column(name = "batizado", nullable = false)
    private Boolean batizado = Boolean.FALSE;

    @Column(name = "url_certidao_batismo")
    private String urlCertidaoBatismo;

    @Column(name = "primeira_comunhao", nullable = false)
    private Boolean primeiraComunhao = Boolean.FALSE;

    @Column(name = "url_comprovante_comunhao")
    private String urlComprovanteComunhao;

    @Column(name = "observacoes_internas")
    private String observacoesInternas;

    public FilaEspera() {
    }

    public FilaEspera(Catequizando catequizando, String sacramentoDesejado) {
        this.catequizando = catequizando;
        this.sacramentoDesejado = sacramentoDesejado;
        this.dataSolicitacao = LocalDate.now();
        this.criadoEm = LocalDateTime.now();
        this.status = "PENDENTE";
        if (catequizando != null) {
            this.nomeCompleto = catequizando.getNome();
            this.email = catequizando.getEmail();
            this.telefoneWhatsapp = catequizando.getTelefone();
            this.dataNascimento = catequizando.getDataNascimento();
            this.cep = catequizando.getCep();
            this.enderecoCompleto = catequizando.getEnderecoCompleto();
            this.nomePai = catequizando.getNomePai();
            this.estadoCivilPai = catequizando.getEstadoCivilPai();
            this.telefonePai = catequizando.getTelefonePai();
            this.nomeMae = catequizando.getNomeMae();
            this.estadoCivilMae = catequizando.getEstadoCivilMae();
            this.telefoneMae = catequizando.getTelefoneMae();
            this.batizado = Boolean.TRUE.equals(catequizando.getBatizado());
            this.urlCertidaoBatismo = catequizando.getUrlCertidaoBatismo();
            this.primeiraComunhao = Boolean.TRUE.equals(catequizando.getPrimeiraComunhao());
            this.urlComprovanteComunhao = catequizando.getUrlComprovanteComunhao();
        }
    }

    public void atualizarStatus(DadosAtualizacaoFila dados) {
        if (dados.status() != null && !dados.status().isBlank()) {
            this.status = dados.status();
        }
        if (dados.observacoesInternas() != null) {
            this.observacoesInternas = dados.observacoesInternas();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Catequizando getCatequizando() {
        return catequizando;
    }

    public void setCatequizando(Catequizando catequizando) {
        this.catequizando = catequizando;
    }

    public Turma getTurmaAlocada() {
        return turmaAlocada;
    }

    public void setTurmaAlocada(Turma turmaAlocada) {
        this.turmaAlocada = turmaAlocada;
    }

    public String getSacramentoDesejado() {
        return sacramentoDesejado;
    }

    public void setSacramentoDesejado(String sacramentoDesejado) {
        this.sacramentoDesejado = sacramentoDesejado;
    }

    public LocalDate getDataSolicitacao() {
        return dataSolicitacao;
    }

    public void setDataSolicitacao(LocalDate dataSolicitacao) {
        this.dataSolicitacao = dataSolicitacao;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getTallyResponseId() {
        return tallyResponseId;
    }

    public void setTallyResponseId(String tallyResponseId) {
        this.tallyResponseId = tallyResponseId;
    }

    public LocalDateTime getDataEnvioTally() {
        return dataEnvioTally;
    }

    public void setDataEnvioTally(LocalDateTime dataEnvioTally) {
        this.dataEnvioTally = dataEnvioTally;
    }

    public LocalDateTime getCriadoEm() {
        return criadoEm;
    }

    public void setCriadoEm(LocalDateTime criadoEm) {
        this.criadoEm = criadoEm;
    }

    public String getNomeCompleto() {
        return nomeCompleto;
    }

    public void setNomeCompleto(String nomeCompleto) {
        this.nomeCompleto = nomeCompleto;
    }

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public void setDataNascimento(LocalDate dataNascimento) {
        this.dataNascimento = dataNascimento;
    }

    public String getCep() {
        return cep;
    }

    public void setCep(String cep) {
        this.cep = cep;
    }

    public String getEnderecoCompleto() {
        return enderecoCompleto;
    }

    public void setEnderecoCompleto(String enderecoCompleto) {
        this.enderecoCompleto = enderecoCompleto;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getTelefoneWhatsapp() {
        return telefoneWhatsapp;
    }

    public void setTelefoneWhatsapp(String telefoneWhatsapp) {
        this.telefoneWhatsapp = telefoneWhatsapp;
    }

    public String getNomePai() {
        return nomePai;
    }

    public void setNomePai(String nomePai) {
        this.nomePai = nomePai;
    }

    public String getEstadoCivilPai() {
        return estadoCivilPai;
    }

    public void setEstadoCivilPai(String estadoCivilPai) {
        this.estadoCivilPai = estadoCivilPai;
    }

    public String getTelefonePai() {
        return telefonePai;
    }

    public void setTelefonePai(String telefonePai) {
        this.telefonePai = telefonePai;
    }

    public String getNomeMae() {
        return nomeMae;
    }

    public void setNomeMae(String nomeMae) {
        this.nomeMae = nomeMae;
    }

    public String getEstadoCivilMae() {
        return estadoCivilMae;
    }

    public void setEstadoCivilMae(String estadoCivilMae) {
        this.estadoCivilMae = estadoCivilMae;
    }

    public String getTelefoneMae() {
        return telefoneMae;
    }

    public void setTelefoneMae(String telefoneMae) {
        this.telefoneMae = telefoneMae;
    }

    public Boolean getBatizado() {
        return batizado;
    }

    public void setBatizado(Boolean batizado) {
        this.batizado = batizado != null ? batizado : Boolean.FALSE;
    }

    public String getUrlCertidaoBatismo() {
        return urlCertidaoBatismo;
    }

    public void setUrlCertidaoBatismo(String urlCertidaoBatismo) {
        this.urlCertidaoBatismo = urlCertidaoBatismo;
    }

    public Boolean getPrimeiraComunhao() {
        return primeiraComunhao;
    }

    public void setPrimeiraComunhao(Boolean primeiraComunhao) {
        this.primeiraComunhao = primeiraComunhao != null ? primeiraComunhao : Boolean.FALSE;
    }

    public String getUrlComprovanteComunhao() {
        return urlComprovanteComunhao;
    }

    public void setUrlComprovanteComunhao(String urlComprovanteComunhao) {
        this.urlComprovanteComunhao = urlComprovanteComunhao;
    }

    public String getObservacoesInternas() {
        return observacoesInternas;
    }

    public void setObservacoesInternas(String observacoesInternas) {
        this.observacoesInternas = observacoesInternas;
    }
}
