package com.catequiza.admin.controllers;

import com.catequiza.admin.domain.Catequista;
import com.catequiza.admin.repositories.CatequistaRepository;
import com.catequiza.admin.security.SecurityConfig;
import com.catequiza.admin.security.SecurityFilter;
import com.catequiza.admin.security.TokenService;
import com.catequiza.admin.services.ComprovanteProxyException;
import com.catequiza.admin.services.ComprovanteProxyService;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ComprovanteController.class)
@Import({SecurityConfig.class, SecurityFilter.class})
class ComprovanteControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ComprovanteProxyService comprovanteProxyService;

    @MockBean
    private TokenService tokenService;

    @MockBean
    private CatequistaRepository catequistaRepository;

    @Test
    void deveExigirAutenticacaoJwtQuandoRequisicaoNaoTiverToken() throws Exception {
        mockMvc.perform(get("/comprovantes/visualizar")
                        .param("url", "https://storage.tally.so/certidao.pdf"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(comprovanteProxyService);
    }

    @Test
    void deveRejeitarTokenJwtInvalidoCom401() throws Exception {
        when(tokenService.getSubject("token-invalido")).thenThrow(new RuntimeException("Token inválido"));

        mockMvc.perform(get("/comprovantes/visualizar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-invalido")
                        .param("url", "https://storage.tally.so/certidao.pdf"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(comprovanteProxyService);
    }

    @Test
    void deveRetornar200ComContentDispositionInlineParaPdfValidoAutenticado() throws Exception {
        configurarUsuarioAutenticado();
        byte[] pdfBytes = "%PDF-1.4\nconteudo-teste".getBytes(StandardCharsets.UTF_8);

        when(comprovanteProxyService.baixarComprovante("https://storage.tally.so/certidao.pdf"))
                .thenReturn(new ComprovanteProxyService.ComprovanteBaixado(pdfBytes, MediaType.APPLICATION_PDF));

        mockMvc.perform(get("/comprovantes/visualizar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-valido")
                        .param("url", "https://storage.tally.so/certidao.pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, "inline"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("max-age=300")))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("private")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(pdfBytes));
    }

    @Test
    void deveRetornar400QuandoHostForBloqueadoPorAntiSsrf() throws Exception {
        configurarUsuarioAutenticado();
        when(comprovanteProxyService.baixarComprovante(anyString()))
                .thenThrow(new ComprovanteProxyException(
                        HttpStatus.BAD_REQUEST,
                        "Host não permitido para visualização de comprovantes."
                ));

        mockMvc.perform(get("/comprovantes/visualizar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-valido")
                        .param("url", "https://evil.example.com/arquivo.pdf"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Host não permitido para visualização de comprovantes."));
    }

    @Test
    void deveRetornar404QuandoComprovanteNaoExistirNoStorageExterno() throws Exception {
        configurarUsuarioAutenticado();
        when(comprovanteProxyService.baixarComprovante(anyString()))
                .thenThrow(new ComprovanteProxyException(
                        HttpStatus.NOT_FOUND,
                        "Comprovante não encontrado no armazenamento externo."
                ));

        mockMvc.perform(get("/comprovantes/visualizar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-valido")
                        .param("url", "https://storage.tally.so/inexistente.pdf"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Comprovante não encontrado no armazenamento externo."));
    }

    @Test
    void deveRetornar502QuandoOcorrerFalhaDeComunicacaoComStorageExterno() throws Exception {
        configurarUsuarioAutenticado();
        when(comprovanteProxyService.baixarComprovante(anyString()))
                .thenThrow(new ComprovanteProxyException(
                        HttpStatus.BAD_GATEWAY,
                        "Não foi possível obter o comprovante no armazenamento externo."
                ));

        mockMvc.perform(get("/comprovantes/visualizar")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-valido")
                        .param("url", "https://storage.tally.so/erro.pdf"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.message").value("Não foi possível obter o comprovante no armazenamento externo."));
    }

    private void configurarUsuarioAutenticado() {
        Catequista catequista = new Catequista();
        catequista.setId(1L);
        catequista.setEmail("admin@paroquia.org");
        catequista.setNome("Catequista Coordenador");

        when(tokenService.getSubject("token-valido")).thenReturn("admin@paroquia.org");
        when(catequistaRepository.findByEmail("admin@paroquia.org")).thenReturn(Optional.of(catequista));
    }
}
