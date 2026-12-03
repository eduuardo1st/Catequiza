package com.catequiza.admin.controllers;

import com.catequiza.admin.controllers.dto.DadosAprovacaoFila;
import com.catequiza.admin.controllers.dto.DadosAtualizacaoFila;
import com.catequiza.admin.controllers.dto.DadosCadastroFila;
import com.catequiza.admin.controllers.dto.DadosDetalhamentoFila;
import com.catequiza.admin.controllers.dto.DadosObservacoesFila;
import com.catequiza.admin.controllers.dto.DadosRejeicaoFila;
import com.catequiza.admin.services.FilaEsperaService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/fila-espera")
public class FilaEsperaController {

    private final FilaEsperaService filaEsperaService;

    public FilaEsperaController(FilaEsperaService filaEsperaService) {
        this.filaEsperaService = filaEsperaService;
    }

    @GetMapping
    public ResponseEntity<List<DadosDetalhamentoFila>> listar(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) Boolean batizado,
            @RequestParam(required = false) Boolean primeiraComunhao,
            @RequestParam(required = false, defaultValue = "asc") String ordem
    ) {
        var lista = filaEsperaService.listar(status, busca, batizado, primeiraComunhao, ordem);
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DadosDetalhamentoFila> detalhar(@PathVariable Long id) {
        return ResponseEntity.ok(filaEsperaService.detalhar(id));
    }

    @PostMapping
    public ResponseEntity<DadosDetalhamentoFila> cadastrar(
            @RequestBody @Valid DadosCadastroFila dados,
            UriComponentsBuilder uriBuilder
    ) {
        var detalhe = filaEsperaService.cadastrar(dados);
        var uri = uriBuilder.path("/fila-espera/{id}").buildAndExpand(detalhe.id()).toUri();
        return ResponseEntity.created(uri).body(detalhe);
    }

    @PutMapping
    public ResponseEntity<DadosDetalhamentoFila> atualizar(@RequestBody @Valid DadosAtualizacaoFila dados) {
        return ResponseEntity.ok(filaEsperaService.atualizar(dados));
    }

    @PatchMapping("/{id}/observacoes")
    public ResponseEntity<DadosDetalhamentoFila> atualizarObservacoesPatch(
            @PathVariable Long id,
            @RequestBody(required = false) DadosObservacoesFila dados
    ) {
        return ResponseEntity.ok(filaEsperaService.atualizarObservacoes(id, dados));
    }

    @PutMapping("/{id}/observacoes")
    public ResponseEntity<DadosDetalhamentoFila> atualizarObservacoesPut(
            @PathVariable Long id,
            @RequestBody(required = false) DadosObservacoesFila dados
    ) {
        return ResponseEntity.ok(filaEsperaService.atualizarObservacoes(id, dados));
    }

    @PostMapping("/{id}/aprovar")
    public ResponseEntity<DadosDetalhamentoFila> aprovarEAlocar(
            @PathVariable Long id,
            @RequestBody @Valid DadosAprovacaoFila dados
    ) {
        return ResponseEntity.ok(filaEsperaService.aprovarEAlocar(id, dados));
    }

    @PostMapping("/{id}/rejeitar")
    public ResponseEntity<DadosDetalhamentoFila> rejeitar(
            @PathVariable Long id,
            @RequestBody(required = false) DadosRejeicaoFila dados
    ) {
        return ResponseEntity.ok(filaEsperaService.rejeitar(id, dados));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        filaEsperaService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
