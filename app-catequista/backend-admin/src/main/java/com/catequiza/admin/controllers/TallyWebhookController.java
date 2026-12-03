package com.catequiza.admin.controllers;

import com.catequiza.admin.services.TallyWebhookService;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/webhooks/tally")
public class TallyWebhookController {

    private final TallyWebhookService tallyWebhookService;

    public TallyWebhookController(TallyWebhookService tallyWebhookService) {
        this.tallyWebhookService = tallyWebhookService;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> receberWebhook(
            @RequestBody byte[] rawBody,
            @RequestHeader(value = "Tally-Signature", required = false) String signature
    ) {
        if (!tallyWebhookService.assinaturaValida(rawBody, signature)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("erro", "Assinatura Tally-Signature inválida ou ausente."));
        }

        var resultado = tallyWebhookService.processarWebhook(rawBody);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", resultado.jaProcessado() ? "already_processed" : "created");
        if (resultado.tallyResponseId() != null) {
            body.put("tallyResponseId", resultado.tallyResponseId());
        }
        if (resultado.filaId() != null) {
            body.put("id", resultado.filaId());
        }

        return ResponseEntity.ok(body);
    }
}
