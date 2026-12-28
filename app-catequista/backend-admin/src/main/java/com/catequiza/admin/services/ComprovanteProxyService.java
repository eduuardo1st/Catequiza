package com.catequiza.admin.services;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;

@Service
public class ComprovanteProxyService {

    public static final int MAX_BYTES = 10 * 1024 * 1024;
    private static final int MAX_REDIRECTS = 3;
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(15);

    private static final Set<String> HOSTS_EXATOS_PERMITIDOS = Set.of(
            "storage.tally.so",
            "www.w3.org",
            "images.unsplash.com"
    );

    private static final List<String> SUFIXOS_HOSTS_PERMITIDOS = List.of(
            ".tally.so"
    );

    private static final Set<String> SUBTIPOS_IMAGEM_PERMITIDOS = Set.of(
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
            "image/gif",
            "image/bmp",
            "image/avif"
    );

    private final RemoteFetcher remoteFetcher;
    private final DnsResolver dnsResolver;

    @Autowired
    public ComprovanteProxyService() {
        this(criarFetcherPadrao(), InetAddress::getAllByName);
    }

    public ComprovanteProxyService(RemoteFetcher remoteFetcher, DnsResolver dnsResolver) {
        this.remoteFetcher = remoteFetcher;
        this.dnsResolver = dnsResolver;
    }

    public ComprovanteBaixado baixarComprovante(String urlBruta) {
        URI uriAtual = validarUriPermitida(urlBruta);

        for (int salto = 0; salto <= MAX_REDIRECTS; salto++) {
            RemoteResponse resposta = executarRequisicao(uriAtual);
            int status = resposta.statusCode();

            if (ehRedirecionamento(status)) {
                fecharSilenciosamente(resposta.body());
                if (salto == MAX_REDIRECTS) {
                    throw new ComprovanteProxyException(
                            HttpStatus.BAD_GATEWAY,
                            "Limite de redirecionamentos excedido ao buscar o comprovante."
                    );
                }
                String location = resposta.location().orElse(null);
                if (location == null || location.isBlank()) {
                    throw new ComprovanteProxyException(
                            HttpStatus.BAD_GATEWAY,
                            "Redirecionamento inválido recebido do armazenamento externo."
                    );
                }
                uriAtual = validarUriPermitida(uriAtual.resolve(location.trim()).toString());
                continue;
            }

            if (status == HttpStatus.NOT_FOUND.value() || status == HttpStatus.GONE.value()) {
                fecharSilenciosamente(resposta.body());
                throw new ComprovanteProxyException(
                        HttpStatus.NOT_FOUND,
                        "Comprovante não encontrado no armazenamento externo."
                );
            }

            if (status < 200 || status >= 300) {
                fecharSilenciosamente(resposta.body());
                throw new ComprovanteProxyException(
                        HttpStatus.BAD_GATEWAY,
                        "Não foi possível obter o comprovante no armazenamento externo."
                );
            }

            if (resposta.contentLength().isPresent() && resposta.contentLength().get() > MAX_BYTES) {
                fecharSilenciosamente(resposta.body());
                throw new ComprovanteProxyException(
                        HttpStatus.PAYLOAD_TOO_LARGE,
                        "O comprovante excede o limite máximo permitido de 10 MB."
                );
            }

            byte[] conteudo = lerComLimite(resposta.body());
            MediaType mediaType = resolverMediaTypePermitido(
                    resposta.contentType().orElse(null),
                    uriAtual,
                    conteudo
            );

            return new ComprovanteBaixado(conteudo, mediaType);
        }

        throw new ComprovanteProxyException(
                HttpStatus.BAD_GATEWAY,
                "Não foi possível obter o comprovante no armazenamento externo."
        );
    }

    public URI validarUriPermitida(String urlBruta) {
        if (urlBruta == null || urlBruta.isBlank()) {
            throw new ComprovanteProxyException(HttpStatus.BAD_REQUEST, "Informe a URL do comprovante.");
        }

        URI uri;
        try {
            uri = new URI(urlBruta.trim());
        } catch (URISyntaxException ex) {
            throw new ComprovanteProxyException(HttpStatus.BAD_REQUEST, "URL do comprovante inválida.");
        }

        String esquema = uri.getScheme();
        if (esquema == null || !"https".equalsIgnoreCase(esquema)) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_REQUEST,
                    "Apenas URLs HTTPS são permitidas para visualização de comprovantes."
            );
        }

        if (uri.getUserInfo() != null) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_REQUEST,
                    "URL do comprovante contém credenciais embutidas não permitidas."
            );
        }

        int porta = uri.getPort();
        if (porta != -1 && porta != 443) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_REQUEST,
                    "Porta não permitida na URL do comprovante."
            );
        }

        String host = uri.getHost();
        if (host == null || host.isBlank()) {
            throw new ComprovanteProxyException(HttpStatus.BAD_REQUEST, "Host da URL do comprovante inválido.");
        }

        String hostNormalizado = host.toLowerCase(Locale.ROOT);
        if (!ehHostPermitido(hostNormalizado)) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_REQUEST,
                    "Host não permitido para visualização de comprovantes."
            );
        }

        validarResolucaoPublica(hostNormalizado);
        return uri;
    }

    private boolean ehHostPermitido(String host) {
        if (host.equals("localhost")
                || host.endsWith(".localhost")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.endsWith(".")) {
            return false;
        }
        if (pareceEnderecoIp(host)) {
            return false;
        }
        if (HOSTS_EXATOS_PERMITIDOS.contains(host)) {
            return true;
        }
        for (String sufixo : SUFIXOS_HOSTS_PERMITIDOS) {
            if (host.endsWith(sufixo) && host.length() > sufixo.length()) {
                return true;
            }
        }
        return false;
    }

    private boolean pareceEnderecoIp(String host) {
        if (host.contains(":")) {
            return true;
        }
        boolean somenteDigitosEPontos = true;
        for (int i = 0; i < host.length(); i++) {
            char c = host.charAt(i);
            if (!Character.isDigit(c) && c != '.') {
                somenteDigitosEPontos = false;
                break;
            }
        }
        return somenteDigitosEPontos;
    }

    private void validarResolucaoPublica(String host) {
        InetAddress[] enderecos;
        try {
            enderecos = dnsResolver.resolve(host);
        } catch (UnknownHostException ex) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível resolver o host do comprovante."
            );
        }

        if (enderecos == null || enderecos.length == 0) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível resolver o host do comprovante."
            );
        }

        for (InetAddress endereco : enderecos) {
            if (ehEnderecoPrivadoOuReservado(endereco)) {
                throw new ComprovanteProxyException(
                        HttpStatus.BAD_REQUEST,
                        "Destino de rede privado ou reservado não é permitido."
                );
            }
        }
    }

    private boolean ehEnderecoPrivadoOuReservado(InetAddress endereco) {
        if (endereco.isAnyLocalAddress()
                || endereco.isLoopbackAddress()
                || endereco.isLinkLocalAddress()
                || endereco.isSiteLocalAddress()
                || endereco.isMulticastAddress()) {
            return true;
        }

        byte[] bytes = endereco.getAddress();
        if (bytes.length == 4) {
            int b0 = bytes[0] & 0xFF;
            int b1 = bytes[1] & 0xFF;
            if (b0 == 0 || b0 == 127) {
                return true;
            }
            if (b0 == 100 && (b1 & 0xC0) == 64) {
                return true;
            }
            if (b0 == 169 && b1 == 254) {
                return true;
            }
        } else if (bytes.length == 16) {
            int b0 = bytes[0] & 0xFF;
            if ((b0 & 0xFE) == 0xFC) {
                return true;
            }
        }
        return false;
    }

    private RemoteResponse executarRequisicao(URI uri) {
        try {
            return remoteFetcher.fetch(uri);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_GATEWAY,
                    "A leitura do comprovante foi interrompida."
            );
        } catch (IOException ex) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível conectar ao armazenamento externo do comprovante."
            );
        }
    }

    private boolean ehRedirecionamento(int status) {
        return status == 301 || status == 302 || status == 303 || status == 307 || status == 308;
    }

    private byte[] lerComLimite(InputStream inputStream) {
        if (inputStream == null) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_GATEWAY,
                    "Resposta vazia recebida do armazenamento externo."
            );
        }
        try (InputStream in = inputStream; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int lidos;
            int total = 0;
            while ((lidos = in.read(buffer)) != -1) {
                total += lidos;
                if (total > MAX_BYTES) {
                    throw new ComprovanteProxyException(
                            HttpStatus.PAYLOAD_TOO_LARGE,
                            "O comprovante excede o limite máximo permitido de 10 MB."
                    );
                }
                out.write(buffer, 0, lidos);
            }
            return out.toByteArray();
        } catch (ComprovanteProxyException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new ComprovanteProxyException(
                    HttpStatus.BAD_GATEWAY,
                    "Erro ao transferir o conteúdo do comprovante."
            );
        }
    }

    private MediaType resolverMediaTypePermitido(String contentTypeBruto, URI uri, byte[] conteudo) {
        String tipoBase = extrairTipoBase(contentTypeBruto);

        if ("application/pdf".equals(tipoBase)) {
            return MediaType.APPLICATION_PDF;
        }

        if (SUBTIPOS_IMAGEM_PERMITIDOS.contains(tipoBase)) {
            return "image/jpg".equals(tipoBase)
                    ? MediaType.IMAGE_JPEG
                    : MediaType.parseMediaType(tipoBase);
        }

        if (tipoBase == null || "application/octet-stream".equals(tipoBase)) {
            if (urlIndicaPdf(uri) || comecaComAssinaturaPdf(conteudo)) {
                return MediaType.APPLICATION_PDF;
            }
            MediaType imagemPorExtensao = inferirImagemPorExtensao(uri);
            if (imagemPorExtensao != null) {
                return imagemPorExtensao;
            }
        }

        throw new ComprovanteProxyException(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "Tipo de arquivo não suportado para pré-visualização."
        );
    }

    private String extrairTipoBase(String contentTypeBruto) {
        if (contentTypeBruto == null || contentTypeBruto.isBlank()) {
            return null;
        }
        String semParametros = contentTypeBruto.split(";")[0].trim().toLowerCase(Locale.ROOT);
        return semParametros.isEmpty() ? null : semParametros;
    }

    private boolean urlIndicaPdf(URI uri) {
        String path = uri.getPath() != null ? uri.getPath().toLowerCase(Locale.ROOT) : "";
        String query = uri.getQuery() != null ? uri.getQuery().toLowerCase(Locale.ROOT) : "";
        return path.endsWith(".pdf") || query.contains("application/pdf");
    }

    private boolean comecaComAssinaturaPdf(byte[] conteudo) {
        return conteudo != null
                && conteudo.length >= 5
                && conteudo[0] == '%'
                && conteudo[1] == 'P'
                && conteudo[2] == 'D'
                && conteudo[3] == 'F'
                && conteudo[4] == '-';
    }

    private MediaType inferirImagemPorExtensao(URI uri) {
        String path = uri.getPath() != null ? uri.getPath().toLowerCase(Locale.ROOT) : "";
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) {
            return MediaType.IMAGE_JPEG;
        }
        if (path.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (path.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        if (path.endsWith(".gif")) {
            return MediaType.IMAGE_GIF;
        }
        return null;
    }

    private void fecharSilenciosamente(InputStream inputStream) {
        if (inputStream == null) {
            return;
        }
        try {
            inputStream.close();
        } catch (IOException ignored) {
        }
    }

    private static RemoteFetcher criarFetcherPadrao() {
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(CONNECT_TIMEOUT)
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();

        return uri -> {
            HttpRequest request = HttpRequest.newBuilder(uri)
                    .GET()
                    .timeout(READ_TIMEOUT)
                    .header("Accept", "application/pdf, image/*;q=0.9, */*;q=0.1")
                    .build();

            HttpResponse<InputStream> response = client.send(request, HttpResponse.BodyHandlers.ofInputStream());
            Optional<String> contentType = response.headers().firstValue("Content-Type");
            Optional<String> location = response.headers().firstValue("Location");
            Optional<Long> contentLength = response.headers()
                    .firstValue("Content-Length")
                    .flatMap(ComprovanteProxyService::parseLongSeguro);

            return new RemoteResponse(
                    response.statusCode(),
                    contentType,
                    location,
                    contentLength,
                    response.body()
            );
        };
    }

    private static Optional<Long> parseLongSeguro(String valor) {
        try {
            return Optional.of(Long.parseLong(valor.trim()));
        } catch (NumberFormatException ex) {
            return Optional.empty();
        }
    }

    @FunctionalInterface
    public interface RemoteFetcher {
        RemoteResponse fetch(URI uri) throws IOException, InterruptedException;
    }

    @FunctionalInterface
    public interface DnsResolver {
        InetAddress[] resolve(String host) throws UnknownHostException;
    }

    public record RemoteResponse(
            int statusCode,
            Optional<String> contentType,
            Optional<String> location,
            Optional<Long> contentLength,
            InputStream body
    ) {
    }

    public record ComprovanteBaixado(byte[] conteudo, MediaType mediaType) {
    }
}
