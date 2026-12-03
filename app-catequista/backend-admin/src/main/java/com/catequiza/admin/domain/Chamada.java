package com.catequiza.admin.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.time.LocalDateTime;

@Entity
@Table(name = "chamada", uniqueConstraints = @UniqueConstraint(name = "uq_chamada_aula_aluno", columnNames = {"aula_id", "catequizando_matricula"}))
public class Chamada {

    public static final String STATUS_PRESENTE = "PRESENTE";
    public static final String STATUS_AUSENTE = "AUSENTE";
    public static final String STATUS_JUSTIFICADA = "JUSTIFICADA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne
    @JoinColumn(name = "aula_id", nullable = false)
    private Aula aula;

    @ManyToOne
    @JoinColumn(name = "catequizando_matricula", nullable = false)
    private Catequizando catequizando;

    @Column(name = "presente", nullable = false)
    private Boolean presente;

    @Column(name = "status_presenca", nullable = false, length = 20)
    private String statusPresenca = STATUS_PRESENTE;

    @Column(name = "registrado_em")
    private LocalDateTime registradoEm;

    @Column(name = "observacao")
    private String observacao;

    public Chamada() {
    }

    public Chamada(Aula aula, Catequizando catequizando, Boolean presente) {
        this.aula = aula;
        this.catequizando = catequizando;
        aplicarPresenca(Boolean.TRUE.equals(presente) ? STATUS_PRESENTE : STATUS_AUSENTE, null);
    }

    public Chamada(Aula aula, Catequizando catequizando, String statusPresenca, String observacao) {
        this.aula = aula;
        this.catequizando = catequizando;
        aplicarPresenca(statusPresenca, observacao);
    }

    public void aplicarPresenca(String novoStatus, String novaObservacao) {
        String normalizado = novoStatus == null ? STATUS_AUSENTE : novoStatus.trim().toUpperCase();
        if (STATUS_PRESENTE.equals(normalizado)) {
            this.statusPresenca = STATUS_PRESENTE;
            this.presente = Boolean.TRUE;
            if (this.registradoEm == null) {
                this.registradoEm = LocalDateTime.now();
            }
        } else if (STATUS_JUSTIFICADA.equals(normalizado)) {
            this.statusPresenca = STATUS_JUSTIFICADA;
            this.presente = Boolean.FALSE;
            this.registradoEm = null;
        } else {
            this.statusPresenca = STATUS_AUSENTE;
            this.presente = Boolean.FALSE;
            this.registradoEm = null;
        }
        if (novaObservacao != null) {
            String limpa = novaObservacao.trim();
            this.observacao = limpa.isEmpty() ? null : limpa;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Aula getAula() {
        return aula;
    }

    public void setAula(Aula aula) {
        this.aula = aula;
    }

    public Catequizando getCatequizando() {
        return catequizando;
    }

    public void setCatequizando(Catequizando catequizando) {
        this.catequizando = catequizando;
    }

    public Boolean getPresente() {
        return presente;
    }

    public void setPresente(Boolean presente) {
        this.presente = Boolean.TRUE.equals(presente);
        if (this.presente) {
            this.statusPresenca = STATUS_PRESENTE;
            if (this.registradoEm == null) {
                this.registradoEm = LocalDateTime.now();
            }
        } else {
            if (!STATUS_JUSTIFICADA.equalsIgnoreCase(this.statusPresenca)) {
                this.statusPresenca = STATUS_AUSENTE;
            }
            this.registradoEm = null;
        }
    }

    public String getStatusPresenca() {
        return statusPresenca;
    }

    public void setStatusPresenca(String statusPresenca) {
        this.statusPresenca = statusPresenca;
    }

    public LocalDateTime getRegistradoEm() {
        return registradoEm;
    }

    public void setRegistradoEm(LocalDateTime registradoEm) {
        this.registradoEm = registradoEm;
    }

    public String getObservacao() {
        return observacao;
    }

    public void setObservacao(String observacao) {
        this.observacao = observacao;
    }
}
