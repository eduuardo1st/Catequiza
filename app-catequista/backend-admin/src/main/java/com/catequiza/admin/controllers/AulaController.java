package com.catequiza.admin.controllers;

import com.catequiza.admin.controllers.dto.DadosAjustePresenca;
import com.catequiza.admin.controllers.dto.DadosAtualizacaoAula;
import com.catequiza.admin.controllers.dto.DadosCadastroAula;
import com.catequiza.admin.controllers.dto.DadosDetalhamentoAula;
import com.catequiza.admin.controllers.dto.DadosFrequenciaAula;
import com.catequiza.admin.services.AulaService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/aulas")
public class AulaController {

    private final AulaService aulaService;

    public AulaController(AulaService aulaService) {
        this.aulaService = aulaService;
    }

    @PostMapping
    public ResponseEntity<DadosDetalhamentoAula> cadastrar(
            @RequestBody @Valid DadosCadastroAula dados,
            UriComponentsBuilder uriBuilder
    ) {
        var aula = aulaService.cadastrar(dados);
        var uri = uriBuilder.path("/aulas/{id}").buildAndExpand(aula.id()).toUri();
        return ResponseEntity.created(uri).body(aula);
    }

    @GetMapping
    public ResponseEntity<List<DadosDetalhamentoAula>> listar() {
        return ResponseEntity.ok(aulaService.listar());
    }

    @GetMapping("/{id}")
    public ResponseEntity<DadosDetalhamentoAula> detalhar(@PathVariable Long id) {
        return ResponseEntity.ok(aulaService.detalhar(id));
    }

    @GetMapping({"/{id}/frequencia", "/{id}/detalhes"})
    public ResponseEntity<DadosFrequenciaAula> detalharFrequencia(@PathVariable Long id) {
        return ResponseEntity.ok(aulaService.detalharFrequencia(id));
    }

    @PutMapping
    public ResponseEntity<DadosDetalhamentoAula> atualizar(@RequestBody @Valid DadosAtualizacaoAula dados) {
        return ResponseEntity.ok(aulaService.atualizar(dados));
    }

    @PutMapping("/{id}/encerrar")
    public ResponseEntity<DadosDetalhamentoAula> encerrarSessaoPut(@PathVariable Long id) {
        return ResponseEntity.ok(aulaService.encerrarSessao(id));
    }

    @PostMapping("/{id}/encerrar")
    public ResponseEntity<DadosDetalhamentoAula> encerrarSessaoPost(@PathVariable Long id) {
        return ResponseEntity.ok(aulaService.encerrarSessao(id));
    }

    @PutMapping("/{id}/frequencia/{catequizandoId}")
    public ResponseEntity<DadosFrequenciaAula> ajustarPresencaPut(
            @PathVariable Long id,
            @PathVariable Long catequizandoId,
            @RequestBody DadosAjustePresenca dados
    ) {
        return ResponseEntity.ok(aulaService.ajustarPresenca(id, catequizandoId, dados));
    }

    @PatchMapping("/{id}/frequencia/{catequizandoId}")
    public ResponseEntity<DadosFrequenciaAula> ajustarPresencaPatch(
            @PathVariable Long id,
            @PathVariable Long catequizandoId,
            @RequestBody DadosAjustePresenca dados
    ) {
        return ResponseEntity.ok(aulaService.ajustarPresenca(id, catequizandoId, dados));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        aulaService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
