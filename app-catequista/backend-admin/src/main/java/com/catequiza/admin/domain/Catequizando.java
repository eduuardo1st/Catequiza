package com.catequiza.admin.domain;

import com.catequiza.admin.controllers.dto.DadosAtualizacaoCatequizando;
import com.catequiza.admin.controllers.dto.DadosCadastroCatequizando;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "catequizando")
public class Catequizando {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "matricula")
    private Long matricula;

    @Column(name = "cpf", unique = true)
    private String cpf;

    @Column(name = "nome", nullable = false)
    private String nome;

    @Column(name = "telefone")
    private String telefone;

    @Column(name = "email")
    private String email;

    @Column(name = "data_nascimento")
    private LocalDate dataNascimento;

    @Column(name = "cep")
    private String cep;

    @Column(name = "endereco_completo")
    private String enderecoCompleto;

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

    public Catequizando() {
    }

    public Catequizando(DadosCadastroCatequizando dados) {
        this.cpf = normalizarOpcional(dados.cpf());
        this.nome = dados.nome();
        this.telefone = normalizarOpcional(dados.telefone());
        this.email = normalizarOpcional(dados.email());
        this.dataNascimento = dados.dataNascimento();
        this.cep = normalizarOpcional(dados.cep());
        this.enderecoCompleto = normalizarOpcional(dados.enderecoCompleto());
        this.nomePai = normalizarOpcional(dados.nomePai());
        this.estadoCivilPai = normalizarOpcional(dados.estadoCivilPai());
        this.telefonePai = normalizarOpcional(dados.telefonePai());
        this.nomeMae = normalizarOpcional(dados.nomeMae());
        this.estadoCivilMae = normalizarOpcional(dados.estadoCivilMae());
        this.telefoneMae = normalizarOpcional(dados.telefoneMae());
        this.batizado = Boolean.TRUE.equals(dados.batizado());
        this.urlCertidaoBatismo = normalizarOpcional(dados.urlCertidaoBatismo());
        this.primeiraComunhao = Boolean.TRUE.equals(dados.primeiraComunhao());
        this.urlComprovanteComunhao = normalizarOpcional(dados.urlComprovanteComunhao());
    }

    public void preencherDadosDaFila(FilaEspera fila) {
        if (fila.getNomeCompleto() != null && !fila.getNomeCompleto().isBlank()) {
            this.nome = fila.getNomeCompleto();
        }
        if (fila.getTelefoneWhatsapp() != null && !fila.getTelefoneWhatsapp().isBlank()) {
            this.telefone = fila.getTelefoneWhatsapp();
        }
        if (fila.getEmail() != null && !fila.getEmail().isBlank()) {
            this.email = fila.getEmail();
        }
        if (fila.getDataNascimento() != null) {
            this.dataNascimento = fila.getDataNascimento();
        }
        if (fila.getCep() != null && !fila.getCep().isBlank()) {
            this.cep = fila.getCep();
        }
        if (fila.getEnderecoCompleto() != null && !fila.getEnderecoCompleto().isBlank()) {
            this.enderecoCompleto = fila.getEnderecoCompleto();
        }
        if (fila.getNomePai() != null && !fila.getNomePai().isBlank()) {
            this.nomePai = fila.getNomePai();
        }
        if (fila.getEstadoCivilPai() != null && !fila.getEstadoCivilPai().isBlank()) {
            this.estadoCivilPai = fila.getEstadoCivilPai();
        }
        if (fila.getTelefonePai() != null && !fila.getTelefonePai().isBlank()) {
            this.telefonePai = fila.getTelefonePai();
        }
        if (fila.getNomeMae() != null && !fila.getNomeMae().isBlank()) {
            this.nomeMae = fila.getNomeMae();
        }
        if (fila.getEstadoCivilMae() != null && !fila.getEstadoCivilMae().isBlank()) {
            this.estadoCivilMae = fila.getEstadoCivilMae();
        }
        if (fila.getTelefoneMae() != null && !fila.getTelefoneMae().isBlank()) {
            this.telefoneMae = fila.getTelefoneMae();
        }
        if (Boolean.TRUE.equals(fila.getBatizado())) {
            this.batizado = Boolean.TRUE;
        }
        if (fila.getUrlCertidaoBatismo() != null && !fila.getUrlCertidaoBatismo().isBlank()) {
            this.urlCertidaoBatismo = fila.getUrlCertidaoBatismo();
        }
        if (Boolean.TRUE.equals(fila.getPrimeiraComunhao())) {
            this.primeiraComunhao = Boolean.TRUE;
        }
        if (fila.getUrlComprovanteComunhao() != null && !fila.getUrlComprovanteComunhao().isBlank()) {
            this.urlComprovanteComunhao = fila.getUrlComprovanteComunhao();
        }
    }

    public void atualizarInformacoes(DadosAtualizacaoCatequizando dados) {
        if (dados.nome() != null && !dados.nome().isBlank()) {
            this.nome = dados.nome();
        }
        if (dados.telefone() != null) {
            this.telefone = normalizarOpcional(dados.telefone());
        }
        if (dados.email() != null) {
            this.email = normalizarOpcional(dados.email());
        }
        if (dados.dataNascimento() != null) {
            this.dataNascimento = dados.dataNascimento();
        }
        if (dados.cep() != null) {
            this.cep = normalizarOpcional(dados.cep());
        }
        if (dados.enderecoCompleto() != null) {
            this.enderecoCompleto = normalizarOpcional(dados.enderecoCompleto());
        }
        if (dados.nomePai() != null) {
            this.nomePai = normalizarOpcional(dados.nomePai());
        }
        if (dados.estadoCivilPai() != null) {
            this.estadoCivilPai = normalizarOpcional(dados.estadoCivilPai());
        }
        if (dados.telefonePai() != null) {
            this.telefonePai = normalizarOpcional(dados.telefonePai());
        }
        if (dados.nomeMae() != null) {
            this.nomeMae = normalizarOpcional(dados.nomeMae());
        }
        if (dados.estadoCivilMae() != null) {
            this.estadoCivilMae = normalizarOpcional(dados.estadoCivilMae());
        }
        if (dados.telefoneMae() != null) {
            this.telefoneMae = normalizarOpcional(dados.telefoneMae());
        }
        if (dados.batizado() != null) {
            this.batizado = dados.batizado();
        }
        if (dados.urlCertidaoBatismo() != null) {
            this.urlCertidaoBatismo = normalizarOpcional(dados.urlCertidaoBatismo());
        }
        if (dados.primeiraComunhao() != null) {
            this.primeiraComunhao = dados.primeiraComunhao();
        }
        if (dados.urlComprovanteComunhao() != null) {
            this.urlComprovanteComunhao = normalizarOpcional(dados.urlComprovanteComunhao());
        }
    }

    private String normalizarOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String trimmed = valor.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public Long getMatricula() {
        return matricula;
    }

    public void setMatricula(Long matricula) {
        this.matricula = matricula;
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        this.cpf = normalizarOpcional(cpf);
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getTelefone() {
        return telefone;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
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
}
