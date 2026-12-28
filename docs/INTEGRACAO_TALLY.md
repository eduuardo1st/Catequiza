# Integração de Pré-Matrícula com Tally.so

A pré-matrícula da catequese da Paróquia Nossa Senhora do Carmo é coletada por um formulário no **Tally.so** e integrada automaticamente ao painel administrativo do **Catequiza** via webhook autenticado com **HMAC-SHA256**.

---

## Fluxo Ponta a Ponta

```mermaid
sequenceDiagram
    participant Fam as Família / Responsável
    participant Tally as Tally.so
    participant API as backend-admin (POST /webhooks/tally)
    participant DB as PostgreSQL (fila_espera)
    participant Cat as Catequista (frontend-admin)

    Fam->>Tally: Preenche formulário e anexa comprovantes (imagem ou PDF)
    Tally->>API: POST /webhooks/tally (JSON bruto + cabeçalho Tally-Signature)
    API->>API: Valida HMAC-SHA256 (TALLY_WEBHOOK_SECRET) em tempo constante
    alt Assinatura inválida ou ausente (quando segredo configurado)
        API-->>Tally: 401 Unauthorized
    else Assinatura válida
        API->>DB: Verifica idempotência por tally_response_id
        alt Já processado anteriormente
            API-->>Tally: 200 OK (status: "already_processed")
        else Nova inscrição
            API->>API: Mapeia campos por rótulo normalizado e infere sacramento
            API->>DB: Insere em fila_espera com status "PENDENTE"
            API-->>Tally: 200 OK (status: "created", id, tallyResponseId)
        end
    end
    Cat->>API: Consulta GET /fila-espera e abre ficha completa
    Cat->>API: Aprova (POST /fila-espera/{id}/aprovar) ou Recusa (POST /fila-espera/{id}/rejeitar)
```

---

## Segurança e Idempotência do Webhook

### Validação Criptográfica (`Tally-Signature`)

Implementada em `TallyWebhookController` e `TallyWebhookService`:

- O endpoint `POST /webhooks/tally` é público (`permitAll()` no `SecurityConfig`) para receber chamadas externas do Tally.so.
- O controller recebe o corpo bruto da requisição como `byte[] rawBody` (sem desserialização prévia, preservando exatamente os bytes assinados pelo Tally).
- Quando a variável `TALLY_WEBHOOK_SECRET` (propriedade `tally.webhook.secret`) está configurada:
  1. Calcula `HMAC-SHA256(rawBody, TALLY_WEBHOOK_SECRET)` e codifica em **Base64**.
  2. Compara o resultado com o cabeçalho `Tally-Signature` usando `MessageDigest.isEqual` (comparação em tempo constante contra *timing attacks*).
  3. Se o cabeçalho estiver ausente ou inválido, retorna **`401 Unauthorized`** com `{"erro": "Assinatura Tally-Signature inválida ou ausente."}`.
- Se `TALLY_WEBHOOK_SECRET` estiver vazio (ambiente local de desenvolvimento/testes), a validação de assinatura é ignorada para facilitar testes locais. **Em produção/dev no Render, configure sempre o segredo.**

### Resiliência a Cold Start e Retry Transitório

- Quando o Neon está hibernando no instante em que um formulário é enviado, o pool HikariCP aguarda até `30s` (`connection-timeout=30000`) pelo despertar do banco.
- Caso ainda ocorra uma falha transitória de conexão (`TransientDataAccessException`, `DataAccessResourceFailureException`, `CannotGetJdbcConnectionException`, `CannotCreateTransactionException` ou causa raiz `SQLTransientConnectionException`), o `TallyWebhookService` executa **até 3 tentativas** com backoff progressivo configurável (padrão `1000ms`, `2000ms`, `4000ms`, via `tally.webhook.retry.max-attempts` e `tally.webhook.retry.backoff-ms`), abrindo uma nova transação a cada tentativa e preservando integralmente a verificação de idempotência por `tally_response_id`.
- **Sem retry em erros definitivos:** assinatura HMAC inválida (`401`), JSON/estrutura inválida (`400`) e violações de regra de negócio falham imediatamente na primeira tentativa.
- **Sinalização correta de falha (`503 Service Unavailable`):** se todas as tentativas falharem por indisponibilidade do banco, a exceção sobe para o `TratadorDeErros`, que responde **`503 Service Unavailable`** (nunca `200 OK`), garantindo que o mecanismo nativo de retentativa do Tally.so reenvie a submissão automaticamente.

### Garantia de Idempotência

- O identificador da submissão é extraído de `data.responseId` (com fallback para `data.submissionId`) e persistido na coluna única `fila_espera.tally_response_id`.
- Antes de inserir, o serviço verifica `existsByTallyResponseId(responseId)`. Também trata eventual condição de corrida via `DataIntegrityViolationException`.
- Em caso de reenvio (retry do Tally), a API responde **`200 OK`** com `{"status": "already_processed", "tallyResponseId": "..."}` sem duplicar o registro na fila.

### Fuso Horário e Datas

- A data/hora de envio é lida de `data.createdAt` (fallback `root.createdAt` ou relógio atual) e convertida para **`America/Sao_Paulo`**, sendo salva em `data_envio_tally`, `criado_em` e `data_solicitacao`.
- Campos de data de nascimento aceitam os formatos `yyyy-MM-dd` (ISO), `dd/MM/yyyy` e `dd-MM-yyyy`.

---

## Tabela de Mapeamento de Campos (Tally.so → Banco de Dados)

O `TallyWebhookService` normaliza os rótulos (`label`) removendo acentos, pontuação e maiúsculas, permitindo tolerância a pequenas variações de texto no formulário do Tally. Para campos do tipo `MULTIPLE_CHOICE`, `DROPDOWN` e `CHECKBOXES`, o serviço resolve automaticamente o ID selecionado para o texto da opção correspondente em `field.options`.

| # | Campo no Formulário Tally.so | Regra de Detecção no Rótulo (`label`) | Coluna em `fila_espera` | Coluna sincronizada em `catequizando` (ao aprovar) | Transformação / Regra |
| --- | --- | --- | --- | --- | --- |
| 1 | Nome completo do(a) catequizando(a) | Contém `nome` + (`catequizand` ou `completo`), fora de pai/mãe | `nome_completo` | `nome` | Texto trimado |
| 2 | Data de nascimento | Contém `nascimento` | `data_nascimento` | `data_nascimento` | Aceita `yyyy-MM-dd`, `dd/MM/yyyy` ou `dd-MM-yyyy` |
| 3 | CEP | Contém palavra isolada `cep` | `cep` | `cep` | Texto trimado |
| 4 | Endereço completo | Contém `endereco` | `endereco_completo` | `endereco_completo` | Texto trimado |
| 5 | E-mail | Contém `email` ou `e mail` | `email` | `email` | Texto trimado |
| 6 | Telefone / WhatsApp do(a) catequizando(a) | Contém `telefone`, `whatsapp` ou `celular` (sem `pai`/`mae`) | `telefone_whatsapp` | `telefone` | Texto trimado |
| 7 | Nome do pai | Palavra `pai` + `nome` | `nome_pai` | `nome_pai` | Texto trimado |
| 8 | Estado civil do pai | Palavra `pai` + `estado civil` | `estado_civil_pai` | `estado_civil_pai` | Padronizado: `Solteiro`, `Casado`, `Separado`, `Divorciado`, `Viúvo` |
| 9 | Telefone / WhatsApp do pai | Palavra `pai` + (`telefone`, `whatsapp` ou `celular`) | `telefone_pai` | `telefone_pai` | Texto trimado |
| 10 | Nome da mãe | Palavra `mae` + `nome` | `nome_mae` | `nome_mae` | Texto trimado |
| 11 | Estado civil da mãe | Palavra `mae` + `estado civil` | `estado_civil_mae` | `estado_civil_mae` | Padronizado: `Solteira`, `Casada`, `Separada`, `Divorciada`, `Viúva` |
| 12 | Telefone / WhatsApp da mãe | Palavra `mae` + (`telefone`, `whatsapp` ou `celular`) | `telefone_mae` | `telefone_mae` | Texto trimado |
| 13 | É batizado(a)? | Contém `batizad` ou igual a `batismo` (não sendo anexo) | `batizado` | `batizado` | Booleano (`sim`, `s`, `true`, `yes`, `1` → `true`) |
| 14 | Certidão / Comprovante de Batismo | Tipo `FILE_UPLOAD` + `batism` (ou rótulo com `comprovante`/`certidao`/`anexe` + `batism`) | `url_certidao_batismo` | `url_certidao_batismo` | Extrai `value[0].url` (ou `value.url`) |
| 15 | Fez 1ª Comunhão? | Contém `primeira comunhao`, `1 comunhao` ou `comunhao` (não sendo anexo) | `primeira_comunhao` | `primeira_comunhao` | Booleano (`sim`, `s`, `true`, `yes`, `1` → `true`) |
| 16 | Comprovante de 1ª Comunhão | Tipo `FILE_UPLOAD` + `comunh` (ou rótulo com `comprovante`/`certidao`/`anexe` + `comunh`) | `url_comprovante_comunhao` | `url_comprovante_comunhao` | Extrai `value[0].url` (ou `value.url`) |

### Inferência Automática do Sacramento Desejado

Quando o formulário não informa explicitamente um campo de sacramento desejado, o `TallyWebhookService` infere `fila_espera.sacramento_desejado` com base nos sacramentos já recebidos:

| `batizado` | `primeira_comunhao` | `sacramento_desejado` inferido |
| --- | --- | --- |
| `true` | `true` | `Crisma` |
| `true` | `false` | `1ª Eucaristia` |
| `false` | `true` | `Crisma` |
| `false` | `false` | `Batismo / 1ª Eucaristia` |

---

## Regras de Upload e Visualização de Comprovantes (Imagem e PDF)

1. **Armazenamento da URL:** o Tally.so envia arquivos anexados em campos `FILE_UPLOAD` como array de objetos contendo `url`. O `backend-admin` persiste a URL do primeiro arquivo em `url_certidao_batismo` ou `url_comprovante_comunhao` (sem duplicar binários no PostgreSQL).
2. **Detecção de tipo no `frontend-admin`:** a função `isPdfUrl` (`filaHelpers.ts`) identifica documentos PDF pela extensão `.pdf` (ignorando query string) ou pelo parâmetro `content-type=application/pdf`. Os demais anexos são tratados inicialmente como imagem (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif` ou URL assinada sem extensão).
3. **Experiência na triagem e no dossiê (`ComprovanteCard` + `ComprovanteViewerModal`):**
   - **Imagens:** exibem miniatura clicável com carregamento progressivo e abrem em visualizador tela cheia com controles de zoom (`50%` a `250%`), reset, abertura em nova aba e download.
   - **PDFs (Proxy autenticado + Blob URL):** como o armazenamento `storage.tally.so` envia cabeçalho `X-Frame-Options` que bloqueia incorporação direta em `iframe`, o `ComprovanteViewerModal` busca o documento autenticado via `GET /comprovantes/visualizar?url=...` (`responseType: 'blob'`), gera uma `Blob URL` local (`URL.createObjectURL`) para renderizar o `iframe` sem bloqueio e revoga o recurso (`URL.revokeObjectURL`) automaticamente ao fechar o modal ou trocar de comprovante.
   - **Proteção anti-SSRF no proxy (`ComprovanteProxyService`):** exige JWT válido (`401` sem token), aceita apenas HTTPS nos hosts permitidos (`storage.tally.so`, `*.tally.so`, `www.w3.org` e `images.unsplash.com`), bloqueia `localhost`, IPs privados/reservados (inclusive após resolução DNS) e redirecionamentos para fora da allowlist (`400`), aplica timeout (`10s` conexão / `15s` leitura), limita o download a `10 MB` (`413`), valida `Content-Type` (`application/pdf` ou `image/*` seguro — normalizando `application/octet-stream` de URLs `.pdf` para `application/pdf` e rejeitando `image/svg+xml`) e responde com `Content-Disposition: inline`, `X-Content-Type-Options: nosniff` e `Cache-Control: private, max-age=300`.
   - **Fallback seguro:** se o carregamento da miniatura ou do proxy falhar, a interface mantém mensagem amigável com botões de **Tentar novamente**, **Abrir em nova aba** e **Baixar**.
4. **Propagação na aprovação:** ao aprovar e alocar uma inscrição (`POST /fila-espera/{id}/aprovar`), o sistema cria (ou atualiza) o registro em `catequizando` copiando todos os dados de filiação, contato, endereço, sacramentos e **URLs dos comprovantes**, vincula a `matricula_turma` com status `ATIVA` e marca a fila como `ALOCADO` associada à `turma_alocada_id`.

---

## Passo a Passo de Configuração (Tally.so + Render)

### 1. Configurar o Webhook no Tally.so

1. Acesse o formulário de pré-matrícula no painel do **Tally.so**.
2. Abra a aba **Integrations** → **Webhooks** → **Connect**.
3. Em **Endpoint URL**, informe a URL pública do `backend-admin`:
   ```text
   https://<seu-servico-backend-admin>.onrender.com/webhooks/tally
   ```
4. Ative a opção **Signing secret** (Segredo de assinatura) no Tally e copie o valor gerado.
5. Salve e mantenha o webhook habilitado para o evento de envio de formulário (`FORM_RESPONSE`).

### 2. Configurar a Variável no Render (`backend-admin`)

1. No painel do **Render**, abra o Web Service do `backend-admin`.
2. Acesse **Environment** → **Environment Variables**.
3. Adicione (ou atualize) a variável:
   - **Key:** `TALLY_WEBHOOK_SECRET`
   - **Value:** `<seu-signing-secret-do-tally>`
4. Salve as alterações para reiniciar o serviço com a nova variável aplicada.

### 3. Validar a Integração

1. Envie uma resposta de teste no formulário do Tally.so (preferencialmente incluindo um anexo de imagem ou PDF).
2. Verifique nos logs do Webhook no Tally o retorno **`200 OK`** com `{"status": "created", ...}`.
3. No painel `frontend-admin`, acesse **Fila de Espera**, confirme a entrada na aba **Pendentes**, abra a ficha lateral e verifique os dados de filiação e a pré-visualização dos comprovantes.

---

## Navegação Relacionada

- [BANCO_DE_DADOS.md](BANCO_DE_DADOS.md) — Estrutura das tabelas `fila_espera` e `catequizando`
- [API.md](API.md) — Detalhes de `POST /webhooks/tally` e `/fila-espera/**`
- [CI_CD_E_DEPLOY.md](CI_CD_E_DEPLOY.md) — Tabela completa de variáveis de ambiente no Render
