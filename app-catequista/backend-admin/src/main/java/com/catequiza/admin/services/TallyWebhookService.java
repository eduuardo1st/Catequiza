package com.catequiza.admin.services;

import com.catequiza.admin.config.TratadorDeErros;
import com.catequiza.admin.domain.FilaEspera;
import com.catequiza.admin.repositories.FilaEsperaRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Supplier;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class TallyWebhookService {

    private static final ZoneId ZONE_BRASILIA = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter DATA_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DATA_BR_HIFEN = DateTimeFormatter.ofPattern("dd-MM-yyyy");
    private static final int DEFAULT_MAX_TENTATIVAS = 3;
    private static final List<Long> DEFAULT_BACKOFF_MS = List.of(1000L, 2000L, 4000L);

    private final FilaEsperaRepository filaEsperaRepository;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;
    private final String webhookSecret;
    private final int maxTentativas;
    private final List<Long> backoffMs;

    @Autowired
    public TallyWebhookService(
            FilaEsperaRepository filaEsperaRepository,
            ObjectMapper objectMapper,
            ObjectProvider<PlatformTransactionManager> transactionManagerProvider,
            @Value("${tally.webhook.secret:}") String webhookSecret,
            @Value("${tally.webhook.retry.max-attempts:3}") int maxTentativas,
            @Value("${tally.webhook.retry.backoff-ms:1000,2000,4000}") List<Long> backoffMs
    ) {
        this(
                filaEsperaRepository,
                objectMapper,
                criarTransactionTemplate(transactionManagerProvider != null ? transactionManagerProvider.getIfAvailable() : null),
                webhookSecret,
                maxTentativas,
                backoffMs
        );
    }

    public TallyWebhookService(
            FilaEsperaRepository filaEsperaRepository,
            ObjectMapper objectMapper,
            String webhookSecret,
            int maxTentativas,
            List<Long> backoffMs
    ) {
        this(filaEsperaRepository, objectMapper, (TransactionTemplate) null, webhookSecret, maxTentativas, backoffMs);
    }

    private TallyWebhookService(
            FilaEsperaRepository filaEsperaRepository,
            ObjectMapper objectMapper,
            TransactionTemplate transactionTemplate,
            String webhookSecret,
            int maxTentativas,
            List<Long> backoffMs
    ) {
        this.filaEsperaRepository = filaEsperaRepository;
        this.objectMapper = objectMapper;
        this.transactionTemplate = transactionTemplate;
        this.webhookSecret = webhookSecret != null ? webhookSecret : "";
        this.maxTentativas = maxTentativas > 0 ? maxTentativas : DEFAULT_MAX_TENTATIVAS;
        this.backoffMs = (backoffMs != null && !backoffMs.isEmpty()) ? List.copyOf(backoffMs) : DEFAULT_BACKOFF_MS;
    }

    private static TransactionTemplate criarTransactionTemplate(PlatformTransactionManager transactionManager) {
        if (transactionManager == null) {
            return null;
        }
        return new TransactionTemplate(transactionManager);
    }

    public boolean assinaturaValida(byte[] rawBody, String signatureHeader) {
        if (webhookSecret.isBlank()) {
            return true;
        }
        if (signatureHeader == null || signatureHeader.isBlank()) {
            return false;
        }
        try {
            Mac hmac = Mac.getInstance("HmacSHA256");
            SecretKeySpec keySpec = new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            hmac.init(keySpec);
            byte[] computed = hmac.doFinal(rawBody);
            String expectedBase64 = Base64.getEncoder().encodeToString(computed);
            return MessageDigest.isEqual(
                    expectedBase64.getBytes(StandardCharsets.UTF_8),
                    signatureHeader.trim().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception ex) {
            return false;
        }
    }

    public ResultadoWebhook processarWebhook(byte[] rawBody) {
        JsonNode root;
        try {
            root = objectMapper.readTree(rawBody);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Payload JSON inválido recebido do Tally.");
        }

        JsonNode data = root.path("data");
        if (data.isMissingNode() || data.isNull()) {
            throw new IllegalArgumentException("Estrutura 'data' ausente no payload do Tally.");
        }

        String responseId = textoOuNulo(data.path("responseId"));
        if (responseId == null) {
            responseId = textoOuNulo(data.path("submissionId"));
        }

        LocalDateTime dataEnvio = parseTimestamp(data.path("createdAt"));
        if (dataEnvio == null) {
            dataEnvio = parseTimestamp(root.path("createdAt"));
        }
        if (dataEnvio == null) {
            dataEnvio = LocalDateTime.now(ZONE_BRASILIA);
        }

        final String responseIdFinal = responseId;
        final LocalDateTime dataEnvioFinal = dataEnvio;

        return executarComRetryTransitorio(() -> executarNaTransacao(
                () -> persistirComIdempotencia(responseIdFinal, dataEnvioFinal, data)
        ));
    }

    private ResultadoWebhook executarComRetryTransitorio(Supplier<ResultadoWebhook> operacao) {
        RuntimeException ultimaExcecao = null;
        for (int tentativa = 1; tentativa <= maxTentativas; tentativa++) {
            try {
                return operacao.get();
            } catch (RuntimeException ex) {
                if (!TratadorDeErros.possuiCausaTransitoriaDeConexao(ex)) {
                    throw ex;
                }
                ultimaExcecao = ex;
                if (tentativa < maxTentativas) {
                    aguardarBackoff(tentativa, ultimaExcecao);
                }
            }
        }
        throw ultimaExcecao;
    }

    private void aguardarBackoff(int tentativa, RuntimeException ultimaExcecao) {
        long esperaMs = backoffMs.get(Math.min(tentativa - 1, backoffMs.size() - 1));
        if (esperaMs <= 0) {
            return;
        }
        try {
            Thread.sleep(esperaMs);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw ultimaExcecao;
        }
    }

    private ResultadoWebhook executarNaTransacao(Supplier<ResultadoWebhook> operacao) {
        if (transactionTemplate == null) {
            return operacao.get();
        }
        return transactionTemplate.execute(status -> operacao.get());
    }

    private ResultadoWebhook persistirComIdempotencia(String responseId, LocalDateTime dataEnvio, JsonNode data) {
        if (responseId != null && filaEsperaRepository.existsByTallyResponseId(responseId)) {
            return new ResultadoWebhook(true, responseId, null);
        }

        FilaEspera fila = construirFilaEspera(responseId, dataEnvio, data);

        try {
            FilaEspera salva = filaEsperaRepository.save(fila);
            return new ResultadoWebhook(false, responseId, salva.getId());
        } catch (DataIntegrityViolationException ex) {
            if (responseId != null && filaEsperaRepository.existsByTallyResponseId(responseId)) {
                return new ResultadoWebhook(true, responseId, null);
            }
            throw ex;
        }
    }

    private FilaEspera construirFilaEspera(String responseId, LocalDateTime dataEnvio, JsonNode data) {
        FilaEspera fila = new FilaEspera();
        fila.setTallyResponseId(responseId);
        fila.setDataEnvioTally(dataEnvio);
        fila.setCriadoEm(dataEnvio);
        fila.setDataSolicitacao(dataEnvio.toLocalDate());
        fila.setStatus("PENDENTE");
        fila.setBatizado(Boolean.FALSE);
        fila.setPrimeiraComunhao(Boolean.FALSE);

        JsonNode fields = data.path("fields");
        if (fields.isArray()) {
            for (JsonNode field : fields) {
                String labelOriginal = textoOuNulo(field.path("label"));
                if (labelOriginal == null) {
                    continue;
                }
                String labelNorm = normalizarRotulo(labelOriginal);
                String tipo = textoOuNulo(field.path("type"));
                String valor = extrairValorCampo(field, tipo);
                if (valor == null) {
                    continue;
                }
                aplicarCampo(fila, labelNorm, tipo, valor);
            }
        }

        if (fila.getSacramentoDesejado() == null || fila.getSacramentoDesejado().isBlank()) {
            fila.setSacramentoDesejado(inferirSacramentoDesejado(fila.getBatizado(), fila.getPrimeiraComunhao()));
        }

        return fila;
    }

    private void aplicarCampo(FilaEspera fila, String labelNorm, String tipo, String valor) {
        boolean isFile = "FILE_UPLOAD".equalsIgnoreCase(tipo);

        if (isFile && labelNorm.contains("batism")) {
            fila.setUrlCertidaoBatismo(valor);
            return;
        }
        if (isFile && labelNorm.contains("comunh")) {
            fila.setUrlComprovanteComunhao(valor);
            return;
        }
        if ((labelNorm.contains("comprovante") || labelNorm.contains("certidao") || labelNorm.contains("anexe"))
                && labelNorm.contains("batism")) {
            fila.setUrlCertidaoBatismo(valor);
            return;
        }
        if ((labelNorm.contains("comprovante") || labelNorm.contains("certidao") || labelNorm.contains("anexe"))
                && labelNorm.contains("comunh")) {
            fila.setUrlComprovanteComunhao(valor);
            return;
        }
        if (labelNorm.contains("batizad") || labelNorm.equals("batismo")) {
            fila.setBatizado(parseBooleano(valor));
            return;
        }
        if (labelNorm.contains("primeira comunhao") || labelNorm.contains("1 comunhao") || labelNorm.contains("comunhao")) {
            fila.setPrimeiraComunhao(parseBooleano(valor));
            return;
        }
        if (contemPalavra(labelNorm, "pai")) {
            if (labelNorm.contains("estado civil")) {
                fila.setEstadoCivilPai(padronizarEstadoCivilPai(valor));
            } else if (labelNorm.contains("telefone") || labelNorm.contains("whatsapp") || labelNorm.contains("celular")) {
                fila.setTelefonePai(valor);
            } else if (labelNorm.contains("nome")) {
                fila.setNomePai(valor);
            }
            return;
        }
        if (contemPalavra(labelNorm, "mae")) {
            if (labelNorm.contains("estado civil")) {
                fila.setEstadoCivilMae(padronizarEstadoCivilMae(valor));
            } else if (labelNorm.contains("telefone") || labelNorm.contains("whatsapp") || labelNorm.contains("celular")) {
                fila.setTelefoneMae(valor);
            } else if (labelNorm.contains("nome")) {
                fila.setNomeMae(valor);
            }
            return;
        }
        if (labelNorm.contains("nome") && (labelNorm.contains("catequizand") || labelNorm.contains("completo"))) {
            fila.setNomeCompleto(valor);
            return;
        }
        if (labelNorm.contains("nascimento")) {
            LocalDate dataNasc = parseData(valor);
            if (dataNasc != null) {
                fila.setDataNascimento(dataNasc);
            }
            return;
        }
        if (contemPalavra(labelNorm, "cep")) {
            fila.setCep(valor);
            return;
        }
        if (labelNorm.contains("endereco")) {
            fila.setEnderecoCompleto(valor);
            return;
        }
        if (labelNorm.contains("e mail") || labelNorm.contains("email")) {
            fila.setEmail(valor);
            return;
        }
        if (labelNorm.contains("telefone") || labelNorm.contains("whatsapp") || labelNorm.contains("celular")) {
            fila.setTelefoneWhatsapp(valor);
        }
    }

    private String extrairValorCampo(JsonNode field, String tipo) {
        JsonNode valueNode = field.path("value");
        if (valueNode.isMissingNode() || valueNode.isNull()) {
            return null;
        }

        if ("FILE_UPLOAD".equalsIgnoreCase(tipo)) {
            if (valueNode.isArray() && !valueNode.isEmpty()) {
                JsonNode primeiro = valueNode.get(0);
                if (primeiro.isObject()) {
                    return textoOuNulo(primeiro.path("url"));
                }
                return textoOuNulo(primeiro);
            }
            if (valueNode.isObject()) {
                return textoOuNulo(valueNode.path("url"));
            }
            return textoOuNulo(valueNode);
        }

        if ("MULTIPLE_CHOICE".equalsIgnoreCase(tipo)
                || "DROPDOWN".equalsIgnoreCase(tipo)
                || "CHECKBOXES".equalsIgnoreCase(tipo)) {
            Map<String, String> opcoes = mapearOpcoes(field.path("options"));
            if (valueNode.isArray() && !valueNode.isEmpty()) {
                String selecionado = textoOuNulo(valueNode.get(0));
                if (selecionado == null) {
                    return null;
                }
                return opcoes.getOrDefault(selecionado, selecionado);
            }
            String selecionado = textoOuNulo(valueNode);
            if (selecionado == null) {
                return null;
            }
            return opcoes.getOrDefault(selecionado, selecionado);
        }

        if (valueNode.isArray()) {
            if (valueNode.isEmpty()) {
                return null;
            }
            JsonNode primeiro = valueNode.get(0);
            if (primeiro.isObject() && primeiro.has("url")) {
                return textoOuNulo(primeiro.path("url"));
            }
            return textoOuNulo(primeiro);
        }

        return textoOuNulo(valueNode);
    }

    private Map<String, String> mapearOpcoes(JsonNode optionsNode) {
        Map<String, String> mapa = new HashMap<>();
        if (optionsNode != null && optionsNode.isArray()) {
            for (JsonNode opt : optionsNode) {
                String id = textoOuNulo(opt.path("id"));
                String text = textoOuNulo(opt.path("text"));
                if (id != null && text != null) {
                    mapa.put(id, text);
                }
            }
        }
        return mapa;
    }

    private String normalizarRotulo(String texto) {
        String semAcento = Normalizer.normalize(texto, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return semAcento.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", " ")
                .trim();
    }

    private boolean contemPalavra(String textoNormalizado, String palavra) {
        return (" " + textoNormalizado + " ").contains(" " + palavra + " ");
    }

    private Boolean parseBooleano(String valor) {
        String norm = normalizarRotulo(valor);
        return norm.equals("sim")
                || norm.startsWith("sim ")
                || norm.equals("s")
                || norm.equals("true")
                || norm.equals("yes")
                || norm.equals("1");
    }

    private LocalDate parseData(String valor) {
        String limpo = valor.trim();
        if (limpo.length() >= 10 && limpo.charAt(4) == '-' && limpo.charAt(7) == '-') {
            try {
                return LocalDate.parse(limpo.substring(0, 10));
            } catch (DateTimeParseException ignored) {
            }
        }
        try {
            return LocalDate.parse(limpo, DATA_BR);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDate.parse(limpo, DATA_BR_HIFEN);
        } catch (DateTimeParseException ignored) {
        }
        return null;
    }

    private LocalDateTime parseTimestamp(JsonNode node) {
        String raw = textoOuNulo(node);
        if (raw == null) {
            return null;
        }
        try {
            return OffsetDateTime.parse(raw).atZoneSameInstant(ZONE_BRASILIA).toLocalDateTime();
        } catch (DateTimeParseException ignored) {
        }
        try {
            return Instant.parse(raw).atZone(ZONE_BRASILIA).toLocalDateTime();
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDateTime.parse(raw);
        } catch (DateTimeParseException ignored) {
        }
        return null;
    }

    private String padronizarEstadoCivilPai(String valor) {
        String norm = normalizarRotulo(valor);
        if (norm.startsWith("solteir")) return "Solteiro";
        if (norm.startsWith("casad")) return "Casado";
        if (norm.startsWith("separad")) return "Separado";
        if (norm.startsWith("divorciad")) return "Divorciado";
        if (norm.startsWith("viuv")) return "Viúvo";
        return valor.trim();
    }

    private String padronizarEstadoCivilMae(String valor) {
        String norm = normalizarRotulo(valor);
        if (norm.startsWith("solteir")) return "Solteira";
        if (norm.startsWith("casad")) return "Casada";
        if (norm.startsWith("separad")) return "Separada";
        if (norm.startsWith("divorciad")) return "Divorciada";
        if (norm.startsWith("viuv")) return "Viúva";
        return valor.trim();
    }

    private String inferirSacramentoDesejado(Boolean batizado, Boolean primeiraComunhao) {
        boolean isBatizado = Boolean.TRUE.equals(batizado);
        boolean isComunhao = Boolean.TRUE.equals(primeiraComunhao);
        if (isBatizado && isComunhao) {
            return "Crisma";
        }
        if (isBatizado) {
            return "1ª Eucaristia";
        }
        if (isComunhao) {
            return "Crisma";
        }
        return "Batismo / 1ª Eucaristia";
    }

    private String textoOuNulo(JsonNode node) {
        if (node == null || node.isMissingNode() || node.isNull()) {
            return null;
        }
        if (node.isTextual()) {
            String val = node.asText().trim();
            return val.isEmpty() ? null : val;
        }
        if (node.isNumber() || node.isBoolean()) {
            return node.asText();
        }
        return null;
    }

    public record ResultadoWebhook(boolean jaProcessado, String tallyResponseId, Long filaId) {
    }
}
