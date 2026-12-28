package com.catequiza.admin.controllers;

import com.catequiza.admin.services.ComprovanteProxyService;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/comprovantes")
public class ComprovanteController {

    private final ComprovanteProxyService comprovanteProxyService;

    public ComprovanteController(ComprovanteProxyService comprovanteProxyService) {
        this.comprovanteProxyService = comprovanteProxyService;
    }

    @GetMapping("/visualizar")
    public ResponseEntity<byte[]> visualizar(@RequestParam("url") String url) {
        var comprovante = comprovanteProxyService.baixarComprovante(url);
        return ResponseEntity.ok()
                .contentType(comprovante.mediaType())
                .contentLength(comprovante.conteudo().length)
                .cacheControl(CacheControl.maxAge(Duration.ofSeconds(300)).cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(comprovante.conteudo());
    }
}
