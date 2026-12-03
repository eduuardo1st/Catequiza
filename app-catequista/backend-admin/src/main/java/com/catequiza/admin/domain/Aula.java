package com.catequiza.admin.domain;

import com.catequiza.admin.controllers.dto.DadosAtualizacaoAula;
import com.catequiza.admin.controllers.dto.DadosCadastroAula;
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
@Table(name = "aula")
public class Aula {

    public static final String STATUS_AO_VIVO = "AO_VIVO";
    public static final String STATUS_ENCERRADA = "ENCERRADA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "turma_id", nullable = false)
    private Turma turma;

    @Column(name = "data", nullable = false)
    private LocalDate data;

    @Column(name = "pin")
    private String pin;

    @Column(name = "horario_expiracao")
    private LocalDateTime horarioExpiracao;

    @Column(name = "descricao_conteudo")
    private String descricaoConteudo;

    @Column(name = "status", nullable = false, length = 20)
    private String status = STATUS_AO_VIVO;

    @Column(name = "encerrado_em")
    private LocalDateTime encerradoEm;

    public Aula() {
    }

    public Aula(DadosCadastroAula dados, Turma turma, String pinTemporario) {
        this.turma = turma;
        this.data = dados.data();
        this.descricaoConteudo = dados.descricaoConteudo();
        this.pin = pinTemporario;
        this.status = STATUS_AO_VIVO;
        this.encerradoEm = null;
        if (dados.minutosValidade() != null && dados.minutosValidade() > 0) {
            this.horarioExpiracao = LocalDateTime.now().plusMinutes(dados.minutosValidade());
        } else {
            this.horarioExpiracao = LocalDateTime.now().plusHours(4);
        }
    }

    public boolean isAoVivo() {
        if (!STATUS_AO_VIVO.equalsIgnoreCase(this.status) || this.pin == null || this.pin.isBlank()) {
            return false;
        }
        return this.horarioExpiracao == null || LocalDateTime.now().isBefore(this.horarioExpiracao);
    }

    public void encerrarSessao() {
        LocalDateTime agora = LocalDateTime.now();
        this.status = STATUS_ENCERRADA;
        this.pin = null;
        this.encerradoEm = agora;
        this.horarioExpiracao = agora;
    }

    public void encerrarPorExpiracaoSeNecessario() {
        if (STATUS_AO_VIVO.equalsIgnoreCase(this.status)
                && this.horarioExpiracao != null
                && !LocalDateTime.now().isBefore(this.horarioExpiracao)) {
            this.status = STATUS_ENCERRADA;
            this.pin = null;
            if (this.encerradoEm == null) {
                this.encerradoEm = this.horarioExpiracao;
            }
        }
    }

    public void atualizarInformacoes(DadosAtualizacaoAula dados) {
        if (dados.data() != null) {
            this.data = dados.data();
        }
        if (dados.descricaoConteudo() != null) {
            this.descricaoConteudo = dados.descricaoConteudo();
        }
        if (dados.status() != null && STATUS_ENCERRADA.equalsIgnoreCase(dados.status().trim())) {
            encerrarSessao();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Turma getTurma() {
        return turma;
    }

    public void setTurma(Turma turma) {
        this.turma = turma;
    }

    public LocalDate getData() {
        return data;
    }

    public void setData(LocalDate data) {
        this.data = data;
    }

    public String getPin() {
        return pin;
    }

    public void setPin(String pin) {
        this.pin = pin;
    }

    public LocalDateTime getHorarioExpiracao() {
        return horarioExpiracao;
    }

    public void setHorarioExpiracao(LocalDateTime horarioExpiracao) {
        this.horarioExpiracao = horarioExpiracao;
    }

    public String getDescricaoConteudo() {
        return descricaoConteudo;
    }

    public void setDescricaoConteudo(String descricaoConteudo) {
        this.descricaoConteudo = descricaoConteudo;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getEncerradoEm() {
        return encerradoEm;
    }

    public void setEncerradoEm(LocalDateTime encerradoEm) {
        this.encerradoEm = encerradoEm;
    }
}
