package com.catequiza.admin.controllers;

import com.catequiza.admin.config.TratadorDeErros;
import com.catequiza.admin.domain.FilaEspera;
import com.catequiza.admin.repositories.CatequistaRepository;
import com.catequiza.admin.repositories.FilaEsperaRepository;
import com.catequiza.admin.security.TokenService;
import com.catequiza.admin.services.TallyWebhookService;
import java.nio.charset.StandardCharsets;
import java.sql.SQLTransientConnectionException;
import java.time.LocalDate;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.TransientDataAccessResourceException;
import org.springframework.http.MediaType;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TallyWebhookController.class)
@Import(TallyWebhookService.class)
@AutoConfigureMockMvc(addFilters = false)
@TestPropertySource(properties = {
        "tally.webhook.secret=segredo-tally-paroquia",
        "tally.webhook.retry.max-attempts=3",
        "tally.webhook.retry.backoff-ms=5,10,20"
})
class TallyWebhookControllerTest {

    private static final String SECRET = "segredo-tally-paroquia";

    private static final String PAYLOAD_COMPLETO = """
            {
              "eventId": "evt_001",
              "eventType": "FORM_RESPONSE",
              "createdAt": "2026-12-02T15:30:00.000Z",
              "data": {
                "responseId": "resp_tally_123",
                "createdAt": "2026-12-02T15:30:00.000Z",
                "fields": [
                  { "label": "Nome completo do(a) catequizando(a)", "type": "INPUT_TEXT", "value": "Clara Beatriz Nogueira" },
                  { "label": "Data de nascimento", "type": "INPUT_DATE", "value": "2016-05-14" },
                  { "label": "CEP", "type": "INPUT_TEXT", "value": "72025-050" },
                  { "label": "Endereço completo", "type": "TEXTAREA", "value": "QSF 05 Casa 12, Taguatinga Sul" },
                  { "label": "E-mail", "type": "INPUT_EMAIL", "value": "familia.nogueira@email.com" },
                  { "label": "Telefone / WhatsApp", "type": "INPUT_PHONE_NUMBER", "value": "(61) 99876-5432" },
                  { "label": "Nome completo do pai", "type": "INPUT_TEXT", "value": "Carlos Eduardo Nogueira" },
                  {
                    "label": "Estado civil do pai",
                    "type": "DROPDOWN",
                    "value": ["opt_p_casado"],
                    "options": [
                      { "id": "opt_p_solteiro", "text": "Solteiro" },
                      { "id": "opt_p_casado", "text": "Casado" }
                    ]
                  },
                  { "label": "Telefone / WhatsApp do pai", "type": "INPUT_PHONE_NUMBER", "value": "(61) 99111-2222" },
                  { "label": "Nome completo da mãe", "type": "INPUT_TEXT", "value": "Fernanda Lima Nogueira" },
                  {
                    "label": "Estado civil da mãe",
                    "type": "DROPDOWN",
                    "value": ["opt_m_casada"],
                    "options": [
                      { "id": "opt_m_casada", "text": "Casada" }
                    ]
                  },
                  { "label": "Telefone / WhatsApp da mãe", "type": "INPUT_PHONE_NUMBER", "value": "(61) 99333-4444" },
                  {
                    "label": "O(a) catequizando(a) é batizado(a)?",
                    "type": "MULTIPLE_CHOICE",
                    "value": ["opt_bat_sim"],
                    "options": [
                      { "id": "opt_bat_sim", "text": "Sim" },
                      { "id": "opt_bat_nao", "text": "Não" }
                    ]
                  },
                  {
                    "label": "Anexe o comprovante (certidão) de Batismo",
                    "type": "FILE_UPLOAD",
                    "value": [{ "url": "https://storage.tally.so/certidao-clara.jpg", "name": "certidao-clara.jpg" }]
                  },
                  {
                    "label": "O(a) catequizando(a) já fez a Primeira Comunhão?",
                    "type": "MULTIPLE_CHOICE",
                    "value": ["opt_com_nao"],
                    "options": [
                      { "id": "opt_com_sim", "text": "Sim" },
                      { "id": "opt_com_nao", "text": "Não" }
                    ]
                  },
                  {
                    "label": "Anexe o comprovante da Primeira Comunhão",
                    "type": "FILE_UPLOAD",
                    "value": []
                  }
                ]
              }
            }
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FilaEsperaRepository filaEsperaRepository;

    @MockBean
    private TokenService tokenService;

    @MockBean
    private CatequistaRepository catequistaRepository;

    @Test
    void deveRejeitarQuandoAssinaturaForInvalida() throws Exception {
        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", "assinatura-invalida")
                        .content(PAYLOAD_COMPLETO))
                .andExpect(status().isUnauthorized());

        verify(filaEsperaRepository, never()).save(any());
    }

    @Test
    void deveProcessarEPersistirTodosOsCamposDoTally() throws Exception {
        String assinatura = gerarAssinatura(PAYLOAD_COMPLETO, SECRET);

        when(filaEsperaRepository.existsByTallyResponseId("resp_tally_123")).thenReturn(false);
        when(filaEsperaRepository.save(any(FilaEspera.class))).thenAnswer(inv -> {
            FilaEspera f = inv.getArgument(0);
            f.setId(42L);
            return f;
        });

        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", assinatura)
                        .content(PAYLOAD_COMPLETO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("created"))
                .andExpect(jsonPath("$.tallyResponseId").value("resp_tally_123"))
                .andExpect(jsonPath("$.id").value(42));

        ArgumentCaptor<FilaEspera> captor = ArgumentCaptor.forClass(FilaEspera.class);
        verify(filaEsperaRepository).save(captor.capture());

        FilaEspera salvo = captor.getValue();
        assertThat(salvo.getTallyResponseId()).isEqualTo("resp_tally_123");
        assertThat(salvo.getNomeCompleto()).isEqualTo("Clara Beatriz Nogueira");
        assertThat(salvo.getDataNascimento()).isEqualTo(LocalDate.of(2016, 5, 14));
        assertThat(salvo.getCep()).isEqualTo("72025-050");
        assertThat(salvo.getEnderecoCompleto()).isEqualTo("QSF 05 Casa 12, Taguatinga Sul");
        assertThat(salvo.getEmail()).isEqualTo("familia.nogueira@email.com");
        assertThat(salvo.getTelefoneWhatsapp()).isEqualTo("(61) 99876-5432");
        assertThat(salvo.getNomePai()).isEqualTo("Carlos Eduardo Nogueira");
        assertThat(salvo.getEstadoCivilPai()).isEqualTo("Casado");
        assertThat(salvo.getTelefonePai()).isEqualTo("(61) 99111-2222");
        assertThat(salvo.getNomeMae()).isEqualTo("Fernanda Lima Nogueira");
        assertThat(salvo.getEstadoCivilMae()).isEqualTo("Casada");
        assertThat(salvo.getTelefoneMae()).isEqualTo("(61) 99333-4444");
        assertThat(salvo.getBatizado()).isTrue();
        assertThat(salvo.getUrlCertidaoBatismo()).isEqualTo("https://storage.tally.so/certidao-clara.jpg");
        assertThat(salvo.getPrimeiraComunhao()).isFalse();
        assertThat(salvo.getUrlComprovanteComunhao()).isNull();
        assertThat(salvo.getStatus()).isEqualTo("PENDENTE");
    }

    @Test
    void deveSerIdempotenteQuandoResponseIdJaExistir() throws Exception {
        String assinatura = gerarAssinatura(PAYLOAD_COMPLETO, SECRET);

        when(filaEsperaRepository.existsByTallyResponseId("resp_tally_123")).thenReturn(true);

        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", assinatura)
                        .content(PAYLOAD_COMPLETO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("already_processed"));

        verify(filaEsperaRepository, never()).save(any());
    }

    @Test
    void deveTerSucessoNaSegundaTentativaAposFalhaTransitoriaDeConexao() throws Exception {
        String assinatura = gerarAssinatura(PAYLOAD_COMPLETO, SECRET);

        when(filaEsperaRepository.existsByTallyResponseId("resp_tally_123"))
                .thenThrow(new CannotGetJdbcConnectionException("Neon acordando", new SQLTransientConnectionException("timeout")))
                .thenReturn(false);
        when(filaEsperaRepository.save(any(FilaEspera.class))).thenAnswer(inv -> {
            FilaEspera f = inv.getArgument(0);
            f.setId(77L);
            return f;
        });

        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", assinatura)
                        .content(PAYLOAD_COMPLETO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("created"))
                .andExpect(jsonPath("$.id").value(77));

        verify(filaEsperaRepository, times(2)).existsByTallyResponseId("resp_tally_123");
        verify(filaEsperaRepository, times(1)).save(any(FilaEspera.class));
    }

    @Test
    void deveTerSucessoNaTerceiraTentativaAposDuasFalhasTransitorias() throws Exception {
        String assinatura = gerarAssinatura(PAYLOAD_COMPLETO, SECRET);

        when(filaEsperaRepository.existsByTallyResponseId("resp_tally_123"))
                .thenThrow(new DataAccessResourceFailureException("Falha 1"))
                .thenThrow(new TransientDataAccessResourceException("Falha 2"))
                .thenReturn(false);
        when(filaEsperaRepository.save(any(FilaEspera.class))).thenAnswer(inv -> {
            FilaEspera f = inv.getArgument(0);
            f.setId(88L);
            return f;
        });

        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", assinatura)
                        .content(PAYLOAD_COMPLETO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("created"))
                .andExpect(jsonPath("$.id").value(88));

        verify(filaEsperaRepository, times(3)).existsByTallyResponseId("resp_tally_123");
        verify(filaEsperaRepository, times(1)).save(any(FilaEspera.class));
    }

    @Test
    void deveRetornar503QuandoTodasAsTentativasFalharemPorConexao() throws Exception {
        String assinatura = gerarAssinatura(PAYLOAD_COMPLETO, SECRET);

        when(filaEsperaRepository.existsByTallyResponseId("resp_tally_123"))
                .thenThrow(new CannotGetJdbcConnectionException("Banco indisponível", new SQLTransientConnectionException("timeout")));

        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", assinatura)
                        .content(PAYLOAD_COMPLETO))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value(TratadorDeErros.MENSAGEM_BANCO_INDISPONIVEL));

        verify(filaEsperaRepository, times(3)).existsByTallyResponseId("resp_tally_123");
        verify(filaEsperaRepository, never()).save(any());
    }

    @Test
    void naoDeveFazerRetryQuandoPayloadForInvalido() throws Exception {
        String payloadSemData = "{\"eventType\":\"FORM_RESPONSE\"}";
        String assinatura = gerarAssinatura(payloadSemData, SECRET);

        mockMvc.perform(post("/webhooks/tally")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Tally-Signature", assinatura)
                        .content(payloadSemData))
                .andExpect(status().isBadRequest());

        verify(filaEsperaRepository, never()).existsByTallyResponseId(any());
        verify(filaEsperaRepository, never()).save(any());
    }

    private String gerarAssinatura(String payload, String secret) throws Exception {
        Mac hmac = Mac.getInstance("HmacSHA256");
        hmac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return Base64.getEncoder().encodeToString(hmac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
    }
}
