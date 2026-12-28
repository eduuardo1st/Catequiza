# Referência da API — Catequiza

O sistema expõe duas APIs REST Spring Boot independentes, ambas com documentação interativa **Swagger / OpenAPI 3** disponível em `/swagger-ui/index.html` (e redirecionamento automático a partir de `GET /`):

- **`backend-admin`** (porta local `8080`): API administrativa da secretaria e catequistas + webhook de pré-matrícula.
- **`backend-aluno`** (porta local `8081`): API pública para check-in de presença por PIN e solicitação de fila de espera.

---

## Convenções de Autenticação e Tratamento de Erros

### Autenticação JWT (`backend-admin`)

- O login é feito via `POST /login` com `email` e `senha` de um catequista cadastrado.
- A resposta retorna um token JWT assinado (`HMAC256`, emissor `Catequiza API`, validade padrão de `2` horas), enviado pelo `frontend-admin` no cabeçalho:
  ```http
  Authorization: Bearer <token-jwt>
  ```
- **Nota técnica sobre o estado atual de `SecurityConfig`:** o `SecurityFilter` valida o cabeçalho `Authorization: Bearer` e autentica o contexto do Spring Security. O endpoint de proxy `/comprovantes/**` exige autenticação JWT obrigatória (`.authenticated()`, retornando `401 Unauthorized` sem token válido), enquanto as demais rotas administrativas permanecem com `.anyRequest().permitAll()` no ambiente atual de integração (`dev`). Na tabela abaixo, `JWT Bearer (obrigatório)` indica proteção estrita no Spring Security e `JWT Bearer (painel)` indica o modelo utilizado pelo painel administrativo.

### Padrão de Respostas de Erro (`TratadorDeErros`)

| Status HTTP | Situação | Estrutura JSON |
| --- | --- | --- |
| `400 Bad Request` | Erro de validação de campos (`@Valid`), regra de negócio (`RuntimeException` / `IllegalArgumentException`) ou URL/host rejeitado pelo filtro anti-SSRF em `/comprovantes/visualizar` | `{"erro": "...", "message": "..."}` (com lista `campos` em falhas de `@Valid` no `backend-admin`) |
| `401 Unauthorized` | Token JWT ausente/inválido em `/comprovantes/**`, ou assinatura `Tally-Signature` inválida/ausente em `POST /webhooks/tally` (quando `TALLY_WEBHOOK_SECRET` configurado) | `{"erro": "..."}` ou corpo vazio (Spring Security) |
| `404 Not Found` | Recurso não encontrado (`EntityNotFoundException`) ou comprovante inexistente no armazenamento externo | `{"erro": "...", "message": "..."}` |
| `409 Conflict` | Violação de integridade ou unicidade no banco (ex.: CPF duplicado) no `backend-admin` | `{"erro": "Conflito de integridade de dados", "message": "..."}` |
| `413 Payload Too Large` | Comprovante remoto excede o limite máximo de `10 MB` em `GET /comprovantes/visualizar` | `{"erro": "...", "message": "..."}` |
| `415 Unsupported Media Type` | Tipo de arquivo remoto não permitido (ex.: HTML ou SVG) em `GET /comprovantes/visualizar` | `{"erro": "...", "message": "..."}` |
| `502 Bad Gateway` | Falha de comunicação, timeout ou erro remoto do armazenamento externo em `GET /comprovantes/visualizar` | `{"erro": "...", "message": "..."}` |
| `503 Service Unavailable` | Banco de dados iniciando/temporariamente indisponível (`TransientDataAccessException`, `DataAccessResourceFailureException`, `CannotGetJdbcConnectionException`, `CannotCreateTransactionException` ou causa raiz `SQLTransientConnectionException`) em qualquer rota de ambos os back-ends, ou falha em `GET /health` | `{"erro": "Banco de dados temporariamente indisponível", "message": "O banco de dados está iniciando após um período de inatividade. Aguarde alguns segundos e tente novamente."}` (ou `{"status": "DOWN", "database": {...}}` em `GET /health`) |

---

## 1. Backend Admin (`app-catequista/backend-admin` — Porta `8080`)

### Infraestrutura, Autenticação e Integrações

| Método | Rota | Autenticação | Resumo do Comportamento | Códigos Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Pública | Redireciona para `/swagger-ui/index.html`. | `302` |
| `GET` | `/ping` | Pública | Keep-alive ultraleve para o Render: retorna `{"status": "ok"}` **sem consultar o banco de dados** (não acorda o Neon). | `200` |
| `GET` | `/health` | Pública | Verifica disponibilidade da API executando `SELECT 1` no PostgreSQL; usado para warm-up sob demanda na tela de Login (`frontend-admin`) e diagnóstico manual. | `200`, `503` |
| `POST` | `/login` | Pública | Autentica catequista (`email`, `senha` com BCrypt) e emite `{ "token": "<jwt>" }`. | `200`, `400`, `403`, `503` |
| `POST` | `/webhooks/tally` | `HMAC-SHA256` (`Tally-Signature`) | Recebe submissão de pré-matrícula do Tally.so com validação em tempo constante, retry transitório (até 3 tentativas) e idempotência por `tally_response_id`. Cria registro `PENDENTE` em `fila_espera`, retorna `already_processed` ou `503` em indisponibilidade persistente do banco. | `200`, `400`, `401`, `503` |
| `GET` | `/comprovantes/visualizar?url=...` | JWT Bearer (obrigatório) | Proxy seguro para visualização embutida de comprovantes (PDF e imagens) hospedados em domínios confiáveis (`storage.tally.so`, subdomínios `*.tally.so`, `www.w3.org` e `images.unsplash.com`), contornando bloqueio `X-Frame-Options`. Aplica proteção anti-SSRF (somente HTTPS, allowlist estrita, bloqueio de IPs privados/reservados via DNS e validação de redirecionamentos), limite de `10 MB`, validação/normalização de `Content-Type` (`application/octet-stream` → `application/pdf` para `.pdf`), `Content-Disposition: inline`, `X-Content-Type-Options: nosniff` e `Cache-Control: private, max-age=300`. | `200`, `400`, `401`, `404`, `413`, `415`, `502` |

### Pré-Matrícula e Fila de Espera (`/fila-espera`)

| Método | Rota | Autenticação | Resumo do Comportamento | Códigos Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/fila-espera` | JWT Bearer (painel) | Lista inscrições da fila com filtros opcionais: `status` (`PENDENTE`, `ALOCADO`, `REJEITADO`, `TODOS`), `busca`, `batizado`, `primeiraComunhao` e `ordem` (`asc` padrão ou `desc`). | `200` |
| `GET` | `/fila-espera/{id}` | JWT Bearer (painel) | Retorna ficha detalhada de uma inscrição (dados pessoais, filiação, sacramentos, comprovantes e notas). | `200`, `404` |
| `POST` | `/fila-espera` | JWT Bearer (painel) | Cadastra inscrição manual vinculada a uma matrícula existente ou a um novo candidato. | `201`, `400`, `404` |
| `PUT` | `/fila-espera` | JWT Bearer (painel) | Atualiza `status` e `observacoesInternas` de uma inscrição existente (`id` no corpo). | `200`, `400`, `404` |
| `PATCH` / `PUT` | `/fila-espera/{id}/observacoes` | JWT Bearer (painel) | Atualiza exclusivamente as observações internas da triagem. | `200`, `404` |
| `POST` | `/fila-espera/{id}/aprovar` | JWT Bearer (painel) | Aprova a inscrição e aloca na turma (`idTurma`): cria ou sincroniza o `Catequizando` com todos os dados/comprovantes da fila, cria `MatriculaTurma` `ATIVA` (se não existir), vincula `turmaAlocada` e altera o status para `ALOCADO`. | `200`, `400`, `404` |
| `POST` | `/fila-espera/{id}/rejeitar` | JWT Bearer (painel) | Recusa/arquiva a inscrição alterando o status para `REJEITADO` e salvando `observacoesInternas` opcionais. | `200`, `404` |
| `DELETE` | `/fila-espera/{id}` | JWT Bearer (painel) | Remove permanentemente a inscrição da fila de espera. | `204` |

### Encontros, PIN Efêmero e Frequência (`/aulas` e `/chamadas`)

| Método | Rota | Autenticação | Resumo do Comportamento | Códigos Principais |
| --- | --- | --- | --- | --- |
| `POST` | `/aulas` | JWT Bearer (painel) | Abre novo encontro `AO_VIVO` para uma turma (`idTurma`, `data`, `descricaoConteudo`, `minutosValidade` opcional; padrão `4h`) e gera PIN efêmero único de 6 caracteres. | `201`, `400`, `404` |
| `GET` | `/aulas` | JWT Bearer (painel) | Lista encontros ordenados com resumo consolidado (`totalMatriculados`, `totalPresentes`, `totalAusentes`, `taxaPresenca`, `nomesAusentesResumo`). Encerra sessões expiradas automaticamente e retorna `pin: null` quando `ENCERRADA`. | `200` |
| `GET` | `/aulas/{id}` | JWT Bearer (painel) | Detalha o resumo de um encontro específico (também encerra se expirado). | `200`, `404` |
| `GET` | `/aulas/{id}/frequencia` | JWT Bearer (painel) | Retorna detalhamento completo da frequência do encontro: resumo da aula + listas ordenadas de `ausentes` e `presentes` (incluindo telefone do catequizando e do responsável). Também exposto no alias `GET /aulas/{id}/detalhes`. | `200`, `404` |
| `PUT` | `/aulas` | JWT Bearer (painel) | Atualiza data, conteúdo ou encerra o encontro (`status: "ENCERRADA"`), consolidando ausências quando encerrado. | `200`, `400`, `404` |
| `PUT` / `POST` | `/aulas/{id}/encerrar` | JWT Bearer (painel) | Encerra a chamada ao vivo imediatamente: define `status = "ENCERRADA"`, limpa `pin = null`, registra `encerradoEm` e cria registros `AUSENTE` para alunos matriculados sem check-in. | `200`, `404` |
| `PUT` / `PATCH` | `/aulas/{id}/frequencia/{catequizandoId}` | JWT Bearer (painel) | Ajusta manualmente a presença de um catequizando (`statusPresenca`: `PRESENTE`, `AUSENTE` ou `JUSTIFICADA`, ou booleano `presente`, + `observacao` opcional) e devolve o objeto atualizado de frequência do encontro. | `200`, `400`, `404` |
| `DELETE` | `/aulas/{id}` | JWT Bearer (painel) | Exclui o encontro e suas chamadas associadas (`ON DELETE CASCADE`). | `204`, `404` |
| `GET` | `/chamadas` | JWT Bearer (painel) | Lista registros de chamada com filtros opcionais por query: `aulaId`, `turmaId` ou `matriculaCatequizando`. | `200` |
| `POST` / `PUT` | `/chamadas` | JWT Bearer (painel) | Registra ou atualiza presença individual (`idAula`, `matriculaCatequizando`, `presente` ou `statusPresenca`, `observacao`). | `200`, `400`, `404` |
| `DELETE` | `/chamadas/{id}` | JWT Bearer (painel) | Remove um registro específico de chamada. | `204` |

### Cadastros Pastorais (`/catequistas`, `/turmas`, `/catequizandos`, `/matriculas`)

| Método | Rota | Autenticação | Resumo do Comportamento | Códigos Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/catequistas` | JWT Bearer (painel) | Lista catequistas cadastrados. | `200` |
| `GET` | `/catequistas/{id}` | JWT Bearer (painel) | Detalha um catequista por ID. | `200`, `404` |
| `GET` | `/turmas` | JWT Bearer (painel) | Lista todas as turmas pastorais. | `200` |
| `GET` | `/turmas/{id}` | JWT Bearer (painel) | Detalha uma turma por ID. | `200`, `404` |
| `POST` | `/turmas` | JWT Bearer (painel) | Cadastra nova turma associada a um `idCatequista`. | `201`, `400`, `404` |
| `PUT` | `/turmas` | JWT Bearer (painel) | Atualiza informações da turma (`id` no corpo). | `200`, `400`, `404` |
| `DELETE` | `/turmas/{id}` | JWT Bearer (painel) | Exclui turma e registros dependentes em cascata. | `204` |
| `GET` | `/catequizandos` | JWT Bearer (painel) | Lista todos os catequizandos com ficha completa. | `200` |
| `GET` | `/catequizandos/{matricula}` | JWT Bearer (painel) | Detalha catequizando por número de matrícula. | `200`, `404` |
| `POST` | `/catequizandos` | JWT Bearer (painel) | Cadastra novo catequizando (CPF opcional, único quando informado). | `201`, `400`, `409` |
| `PUT` | `/catequizandos` | JWT Bearer (painel) | Atualiza dados pessoais, endereço, filiação, sacramentos e URLs de comprovantes (`matricula` no corpo). | `200`, `400`, `404` |
| `DELETE` | `/catequizandos/{matricula}` | JWT Bearer (painel) | Exclui catequizando em cascata. | `204` |
| `GET` | `/matriculas` | JWT Bearer (painel) | Lista vínculos de matrícula entre catequizandos e turmas. | `200` |
| `GET` | `/matriculas/{id}` | JWT Bearer (painel) | Detalha matrícula por ID. | `200`, `404` |
| `POST` | `/matriculas` | JWT Bearer (painel) | Cria matrícula (`matriculaCatequizando`, `idTurma`, `statusMatricula`). | `201`, `400`, `404` |
| `PUT` | `/matriculas` | JWT Bearer (painel) | Atualiza o status da matrícula (`id` no corpo). | `200`, `400`, `404` |
| `DELETE` | `/matriculas/{id}` | JWT Bearer (painel) | Exclui matrícula por ID. | `204` |

---

## 2. Backend Aluno (`app-catequizando/backend-aluno` — Porta `8081`)

API pública sem estado (`STATELESS`) voltada aos fluxos de autoatendimento dos catequizandos:

| Método | Rota | Autenticação | Resumo do Comportamento | Códigos Principais |
| --- | --- | --- | --- | --- |
| `GET` | `/` | Pública | Redireciona para `/swagger-ui/index.html`. | `302` |
| `GET` | `/ping` | Pública | Keep-alive ultraleve para o Render: retorna `{"status": "ok"}` **sem consultar o banco de dados** (não acorda o Neon). | `200` |
| `POST` | `/chamadas` | Pública | Registra presença do catequizando (`matriculaCatequizando`, `pin`). Normaliza o PIN em caixa alta e valida `aula.isSessaoAberta()` (`status = AO_VIVO`, `encerradoEm = null`, `pin` válido e dentro de `horarioExpiracao`). Rejeita com `400` se a chamada estiver encerrada, PIN inválido, matrícula inexistente ou presença já registrada; retorna `503` se o banco estiver indisponível. | `200`, `400`, `503` |
| `POST` | `/fila-espera` | Pública | Registra solicitação na fila de espera para um catequizando já matriculado no sistema (`matriculaCatequizando`, `sacramentoDesejado`). | `200`, `400`, `503` |

---

## Fluxos Críticos Resumidos

### Ciclo de Vida do Encontro e Check-in por PIN

1. Catequista chama `POST /aulas` no `backend-admin` → recebe encontro `AO_VIVO` com `pin` temporário.
2. Catequizando informa matrícula + PIN em `POST /chamadas` no `backend-aluno` → presença gravada como `PRESENTE` com `registrado_em`.
3. Catequista chama `PUT /aulas/{id}/encerrar` no `backend-admin` → `pin` é zerado (`null`), `status` vira `ENCERRADA`, faltantes recebem `AUSENTE`.
4. Novas tentativas em `POST /chamadas` com o PIN antigo retornam `400 Bad Request` (`"Chamada encerrada ou PIN inválido"`).
5. Catequista revisa faltantes em `GET /aulas/{id}/frequencia` e, se necessário, ajusta manualmente via `PATCH /aulas/{id}/frequencia/{catequizandoId}`.

### Pré-Matrícula Tally.so até Matrícula Ativa

1. Tally envia `POST /webhooks/tally` com `Tally-Signature` → `backend-admin` valida `HMAC-SHA256`, verifica `tally_response_id` e salva `PENDENTE` em `fila_espera`.
2. Secretaria lista pendentes via `GET /fila-espera?status=PENDENTE`, registra notas em `PATCH /fila-espera/{id}/observacoes` e verifica comprovantes.
3. Secretaria aciona `POST /fila-espera/{id}/aprovar` informando `idTurma` → `Catequizando` criado/atualizado + `MatriculaTurma` `ATIVA` + fila marcada como `ALOCADO`.

---

## Navegação Relacionada

- [ARQUITETURA.md](ARQUITETURA.md) — Separação entre `backend-admin` e `backend-aluno`
- [INTEGRACAO_TALLY.md](INTEGRACAO_TALLY.md) — Detalhamento do payload e assinatura do webhook Tally
- [BANCO_DE_DADOS.md](BANCO_DE_DADOS.md) — Schema e constraints subjacentes aos endpoints
