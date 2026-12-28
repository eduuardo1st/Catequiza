package com.catequiza.admin.services;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ComprovanteProxyServiceTest {

    private static final ComprovanteProxyService.DnsResolver DNS_PUBLICO =
            host -> new InetAddress[]{InetAddress.getByAddress(host, new byte[]{104, 18, 20, 30})};

    @Test
    void deveRejeitarHostsNaoPermitidosEsquemaHttpLocalhostEIpLiteral() {
        AtomicInteger chamadas = new AtomicInteger(0);
        ComprovanteProxyService service = new ComprovanteProxyService(
                uri -> {
                    chamadas.incrementAndGet();
                    throw new AssertionError("Não deveria consultar rede para URL inválida");
                },
                DNS_PUBLICO
        );

        List<String> urlsProibidas = List.of(
                "",
                "http://storage.tally.so/certidao.pdf",
                "https://evil.com/certidao.pdf",
                "https://eviltally.so/certidao.pdf",
                "https://storage.tally.so@evil.com/certidao.pdf",
                "https://localhost/certidao.pdf",
                "https://127.0.0.1/certidao.pdf",
                "https://169.254.169.254/latest/meta-data",
                "https://storage.tally.so:8443/certidao.pdf"
        );

        for (String url : urlsProibidas) {
            assertThatThrownBy(() -> service.baixarComprovante(url))
                    .isInstanceOf(ComprovanteProxyException.class)
                    .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }

        assertThat(chamadas.get()).isZero();
    }

    @Test
    void deveRejeitarQuandoDnsResolverParaEnderecoPrivadoOuReservado() {
        List<byte[]> ipsPrivados = List.of(
                new byte[]{127, 0, 0, 1},
                new byte[]{10, 0, 0, 5},
                new byte[]{(byte) 192, (byte) 168, 1, 10},
                new byte[]{(byte) 169, (byte) 254, (byte) 169, (byte) 254},
                new byte[]{100, 64, 0, 1}
        );

        for (byte[] ip : ipsPrivados) {
            ComprovanteProxyService service = new ComprovanteProxyService(
                    uri -> {
                        throw new AssertionError("Não deveria baixar de IP privado");
                    },
                    host -> new InetAddress[]{InetAddress.getByAddress(host, ip)}
            );

            assertThatThrownBy(() -> service.baixarComprovante("https://storage.tally.so/certidao.pdf"))
                    .isInstanceOf(ComprovanteProxyException.class)
                    .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                    .isEqualTo(HttpStatus.BAD_REQUEST);
        }
    }

    @Test
    void deveBloquearRedirecionamentoParaHostForaDaAllowlist() {
        AtomicInteger chamadas = new AtomicInteger(0);
        ComprovanteProxyService service = new ComprovanteProxyService(
                uri -> {
                    chamadas.incrementAndGet();
                    return new ComprovanteProxyService.RemoteResponse(
                            302,
                            Optional.empty(),
                            Optional.of("https://malicioso.example.com/interno.pdf"),
                            Optional.empty(),
                            new ByteArrayInputStream(new byte[0])
                    );
                },
                DNS_PUBLICO
        );

        assertThatThrownBy(() -> service.baixarComprovante("https://storage.tally.so/certidao.pdf"))
                .isInstanceOf(ComprovanteProxyException.class)
                .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        assertThat(chamadas.get()).isEqualTo(1);
    }

    @Test
    void deveBaixarPdfValidoENormalizarOctetStreamParaApplicationPdf() {
        byte[] pdfBytes = "%PDF-1.7\ncomprovante-batismo".getBytes(StandardCharsets.UTF_8);
        ComprovanteProxyService service = new ComprovanteProxyService(
                uri -> new ComprovanteProxyService.RemoteResponse(
                        200,
                        Optional.of("application/octet-stream"),
                        Optional.empty(),
                        Optional.of((long) pdfBytes.length),
                        new ByteArrayInputStream(pdfBytes)
                ),
                DNS_PUBLICO
        );

        var resultado = service.baixarComprovante("https://storage.tally.so/uploads/certidao.pdf");

        assertThat(resultado.mediaType()).isEqualTo(MediaType.APPLICATION_PDF);
        assertThat(resultado.conteudo()).isEqualTo(pdfBytes);
    }

    @Test
    void deveAceitarDominiosPermitidosDaV7ERedirecionamentoDentroDaAllowlist() {
        byte[] pdfBytes = "%PDF-1.4\ndummy".getBytes(StandardCharsets.UTF_8);
        AtomicInteger chamadas = new AtomicInteger(0);
        ComprovanteProxyService service = new ComprovanteProxyService(
                uri -> {
                    if (chamadas.getAndIncrement() == 0) {
                        return new ComprovanteProxyService.RemoteResponse(
                                302,
                                Optional.empty(),
                                Optional.of("https://cdn.tally.so/arquivo-final.pdf"),
                                Optional.empty(),
                                new ByteArrayInputStream(new byte[0])
                        );
                    }
                    return new ComprovanteProxyService.RemoteResponse(
                            200,
                            Optional.of("application/pdf; charset=binary"),
                            Optional.empty(),
                            Optional.of((long) pdfBytes.length),
                            new ByteArrayInputStream(pdfBytes)
                    );
                },
                DNS_PUBLICO
        );

        var resultado = service.baixarComprovante("https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf");

        assertThat(chamadas.get()).isEqualTo(2);
        assertThat(resultado.mediaType()).isEqualTo(MediaType.APPLICATION_PDF);
        assertThat(resultado.conteudo()).isEqualTo(pdfBytes);
    }

    @Test
    void deveRejeitarSvgEHtmlCom415() {
        for (String tipo : List.of("image/svg+xml", "text/html")) {
            ComprovanteProxyService service = new ComprovanteProxyService(
                    uri -> new ComprovanteProxyService.RemoteResponse(
                            200,
                            Optional.of(tipo),
                            Optional.empty(),
                            Optional.of(10L),
                            new ByteArrayInputStream("<svg/>".getBytes(StandardCharsets.UTF_8))
                    ),
                    DNS_PUBLICO
            );

            assertThatThrownBy(() -> service.baixarComprovante("https://storage.tally.so/arquivo"))
                    .isInstanceOf(ComprovanteProxyException.class)
                    .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                    .isEqualTo(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
        }
    }

    @Test
    void deveRejeitarArquivoMaiorQue10MbCom413() {
        byte[] gigante = new byte[ComprovanteProxyService.MAX_BYTES + 1];
        ComprovanteProxyService service = new ComprovanteProxyService(
                uri -> new ComprovanteProxyService.RemoteResponse(
                        200,
                        Optional.of("application/pdf"),
                        Optional.empty(),
                        Optional.empty(),
                        new ByteArrayInputStream(gigante)
                ),
                DNS_PUBLICO
        );

        assertThatThrownBy(() -> service.baixarComprovante("https://storage.tally.so/grande.pdf"))
                .isInstanceOf(ComprovanteProxyException.class)
                .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                .isEqualTo(HttpStatus.PAYLOAD_TOO_LARGE);
    }

    @Test
    void deveMapear404EFalhaDeRedePara404E502() {
        ComprovanteProxyService service404 = new ComprovanteProxyService(
                uri -> new ComprovanteProxyService.RemoteResponse(
                        404,
                        Optional.empty(),
                        Optional.empty(),
                        Optional.empty(),
                        new ByteArrayInputStream(new byte[0])
                ),
                DNS_PUBLICO
        );

        assertThatThrownBy(() -> service404.baixarComprovante("https://storage.tally.so/nao-existe.pdf"))
                .isInstanceOf(ComprovanteProxyException.class)
                .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                .isEqualTo(HttpStatus.NOT_FOUND);

        ComprovanteProxyService service502 = new ComprovanteProxyService(
                uri -> {
                    throw new IOException("Timeout");
                },
                DNS_PUBLICO
        );

        assertThatThrownBy(() -> service502.baixarComprovante("https://storage.tally.so/timeout.pdf"))
                .isInstanceOf(ComprovanteProxyException.class)
                .extracting(ex -> ((ComprovanteProxyException) ex).getStatus())
                .isEqualTo(HttpStatus.BAD_GATEWAY);
    }
}
