package com.catequiza.aluno.controllers;

import com.catequiza.aluno.controllers.dto.DadosRegistroChamada;
import com.catequiza.aluno.domain.Chamada;
import com.catequiza.aluno.repositories.AulaRepository;
import com.catequiza.aluno.repositories.CatequizandoRepository;
import com.catequiza.aluno.repositories.ChamadaRepository;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/chamadas")
@CrossOrigin(origins = "*")
public class ChamadaController {

    private static final String ERRO_CHAMADA_ENCERRADA_OU_PIN_INVALIDO = "Chamada encerrada ou PIN inválido";

    private final AulaRepository aulaRepository;
    private final CatequizandoRepository catequizandoRepository;
    private final ChamadaRepository chamadaRepository;

    public ChamadaController(
            AulaRepository aulaRepository,
            CatequizandoRepository catequizandoRepository,
            ChamadaRepository chamadaRepository
    ) {
        this.aulaRepository = aulaRepository;
        this.catequizandoRepository = catequizandoRepository;
        this.chamadaRepository = chamadaRepository;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<String> registrar(@RequestBody @Valid DadosRegistroChamada dados) {
        if (dados.pin() == null || dados.pin().isBlank()) {
            throw new IllegalArgumentException(ERRO_CHAMADA_ENCERRADA_OU_PIN_INVALIDO);
        }

        String pinNormalizado = dados.pin().trim().toUpperCase();
        var aula = aulaRepository.findByPin(pinNormalizado)
                .orElseThrow(() -> new IllegalArgumentException(ERRO_CHAMADA_ENCERRADA_OU_PIN_INVALIDO));

        if (!aula.isSessaoAberta()) {
            throw new IllegalArgumentException(ERRO_CHAMADA_ENCERRADA_OU_PIN_INVALIDO);
        }

        var catequizando = catequizandoRepository.findById(dados.matriculaCatequizando())
                .orElseThrow(() -> new IllegalArgumentException("Matrícula não encontrada"));

        var existente = chamadaRepository.findByAulaAndCatequizando(aula, catequizando);
        if (existente.isPresent()) {
            var chamadaExistente = existente.get();
            if (Boolean.TRUE.equals(chamadaExistente.getPresente())) {
                throw new IllegalArgumentException("Presença já registrada para este aluno nesta aula");
            }
            chamadaExistente.setPresente(true);
            chamadaExistente.setStatusPresenca(Chamada.STATUS_PRESENTE);
            chamadaExistente.setRegistradoEm(LocalDateTime.now());
            chamadaRepository.save(chamadaExistente);
            return ResponseEntity.ok("Presença registrada com sucesso!");
        }

        var chamada = new Chamada(aula, catequizando);
        chamadaRepository.save(chamada);

        return ResponseEntity.ok("Presença registrada com sucesso!");
    }
}
