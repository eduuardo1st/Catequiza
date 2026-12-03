# Arquitetura do Sistema — Catequiza

Este documento descreve a organização do monorepo **Catequiza**, a separação de responsabilidades entre os módulos e as decisões arquiteturais adotadas em produção.

---

## Estrutura do Monorepo

```text
Catequiza/
├── app-catequista/                     # Ecossistema administrativo (secretaria e catequistas)
│   ├── backend-admin/                  # API Spring Boot (Java 21, porta 8080, Flyway ativo)
│   │   └── src/main/resources/db/migration/   # Migrations Flyway V1..V6 (fonte única do schema)
│   └── frontend-admin/                 # SPA React 18 + TypeScript + Vite + Tailwind CSS
├── app-catequizando/                   # Ecossistema público (catequizandos e famílias)
│   ├── backend-aluno/                  # API Spring Boot (Java 21, porta 8081, Flyway desabilitado)
│   └── frontend-aluno/                 # Protótipo estático HTML/CSS/JS (Vercel)
├── .github/
│   ├── workflows/
│   │   ├── ci-cd.yml                   # Quality Gates, Gitleaks e Deploy Hooks do Render
│   │   └── validate-pr-source.yml      # Governança de promoção dev -> homolog -> main
│   ├── dependabot.yml                  # Atualização semanal de dependências (alvo: dev)
│   └── PULL_REQUEST_TEMPLATE.md        # Checklist padrão de revisão
├── docs/                               # Documentação técnica consolidada
├── DESIGN.md                           # Fonte única de verdade da identidade visual carmelita
├── CONTRIBUTING.md                     # Diretrizes de contribuição e qualidade
├── .editorconfig                       # Padrão de encoding, indentação e LF
├── .gitleaksignore                     # Falsos positivos históricos auditados no Gitleaks
└── README.md                           # Porta de entrada do repositório
```

---

## Diagrama de Componentes

```mermaid
flowchart TB
    subgraph Externos["Usuários e Integrações"]
        Sec["Catequista / Secretaria"]
        Alu["Catequizando / Família"]
        Tally["Tally.so (Formulário de Pré-Matrícula)"]
    end

    subgraph RenderAdmin["Camada Administrativa (Render)"]
        FA["frontend-admin (React 18 + Vite + Tailwind)"]
        BA["backend-admin (Spring Boot 3.3.2 :8080)"]
    end

    subgraph Publico["Camada Pública"]
        FAlu["frontend-aluno (Protótipo Estático - Vercel)"]
        BAlu["backend-aluno (Spring Boot 3.3.2 :8081 - Render)"]
    end

    subgraph Dados["Persistência Compartilhada"]
        PG[("PostgreSQL (Neon)")]
    end

    Sec -->|HTTPS| FA
    FA -->|"REST JSON + Bearer JWT"| BA
    Tally -->|"POST /webhooks/tally (HMAC-SHA256)"| BA

    Alu -->|HTTPS| FAlu
    FAlu -->|Fetch REST| BAlu

    BA -->|"JPA + Flyway (V1..V6)"| PG
    BAlu -->|"JPA (ddl-auto=validate, sem Flyway)"| PG
```

---

## Responsabilidades por Módulo

| Módulo | Pacote / Runtime | Responsabilidades Principais |
| --- | --- | --- |
| `app-catequista/backend-admin` | `com.catequiza.admin` (Java 21 / Spring Boot 3.3.2) | Autenticação JWT (`POST /login`), gestão de turmas, catequizandos, catequistas, matrículas, encontros/frequência (ciclo de vida do PIN), triagem da fila de espera, webhook do Tally.so (`POST /webhooks/tally`), health check (`GET /health`) e **gestão exclusiva do schema via Flyway**. |
| `app-catequista/frontend-admin` | React 18 / TypeScript / Vite | Interface administrativa com identidade visual carmelita ([DESIGN.md](../DESIGN.md)): login protegido (`ProtectedRoute`), gerenciamento de turmas (alunos, histórico e chamada), dossiê completo de catequizandos com visualizador de comprovantes, triagem da fila de espera e controle de encontros ao vivo/encerrados. |
| `app-catequizando/backend-aluno` | `com.catequiza.aluno` (Java 21 / Spring Boot 3.3.2) | Endpoints públicos enxutos de check-in de presença por PIN (`POST /chamadas`) e solicitação de fila de espera (`POST /fila-espera`), com validação rigorosa de sessão ativa (`AO_VIVO` e não expirada). |
| `app-catequizando/frontend-aluno` | HTML5 / CSS3 / JS estático | Protótipo público hospedado na Vercel com 3 abas (`Presença por PIN`, `Frequência` e `Fila de Espera`). Ainda fora da esteira de CD do Render; detalhado em [`app-catequizando/frontend-aluno/README.md`](../app-catequizando/frontend-aluno/README.md). |

---

## Separação de Serviços com Banco Compartilhado (*Shared Database Pattern*)

Os back-ends `backend-admin` e `backend-aluno` operam como processos independentes conectados ao **mesmo banco PostgreSQL**, combinando isolamento de tráfego com baixo custo operacional:

1. **Isolamento de carga:** picos de acesso simultâneos dos catequizandos durante a janela de chamada por PIN ficam concentrados na instância do `backend-aluno`, preservando a disponibilidade do painel da secretaria (`backend-admin`).
2. **Delegação exclusiva do Flyway ao `backend-admin`:**
   - No `backend-admin`: `spring.flyway.enabled=true` e `spring.flyway.locations=classpath:db/migration`.
   - No `backend-aluno`: `spring.flyway.enabled=false` (nem possui dependência do Flyway no `pom.xml`).
   - Ambos utilizam `spring.jpa.hibernate.ddl-auto=validate`, impedindo divergência silenciosa entre entidades JPA e o schema real.
3. **Entidades JPA espelhadas:** as tabelas compartilhadas (`catequista`, `turma`, `catequizando`, `matricula_turma`, `aula`, `chamada`, `fila_espera`) possuem entidades correspondentes em ambos os projetos. Qualquer mudança estrutural exige migration incremental no `backend-admin` e sincronização das entidades no `backend-aluno`.

---

## Decisões Arquiteturais Relevantes

### 1. Ciclo de Vida Efêmero do PIN de Chamada

- **Problema anterior:** PINs permaneciam gravados indefinidamente nas aulas encerradas, permitindo reutilização indevida e poluindo o histórico de encontros.
- **Decisão:** o PIN existe **exclusivamente** enquanto o encontro está com `status = 'AO_VIVO'` e dentro do `horario_expiracao`.
  - Na abertura do encontro (`POST /aulas`), o `AulaService` gera um código aleatório de 6 caracteres (alfabeto sem caracteres ambíguos como `0`, `O`, `1`, `I`) via `SecureRandom`, com validade padrão de 4 horas ou configurável via `minutosValidade`.
  - Ao encerrar manualmente (`PUT/POST /aulas/{id}/encerrar`) ou detectar expiração automática na leitura (`encerrarPorExpiracaoSeNecessario`), o backend limpa `pin = NULL`, marca `status = 'ENCERRADA'` e grava `encerrado_em`.
  - No PostgreSQL, o índice único parcial `uq_aula_pin_ativo ON aula (pin) WHERE pin IS NOT NULL` garante unicidade apenas entre PINs ativos, permitindo múltiplos registros históricos com `pin = NULL`.
  - No `backend-aluno`, `POST /chamadas` valida `aula.isSessaoAberta()` (`status == AO_VIVO`, `encerradoEm == null`, `pin` presente e não expirado), retornando `400 Bad Request` (`"Chamada encerrada ou PIN inválido"`) caso contrário.

### 2. Resiliência a Cold Start (Neon Serverless + Render)

- **Contexto:** tanto o banco PostgreSQL hospedado no **Neon** quanto os Web Services gratuitos no **Render** hibernam após períodos de inatividade. O primeiro acesso após hibernação precisa aguardar o despertar do compute sem falhar abruptamente.
- **Pool HikariCP global (`backend-admin` e `backend-aluno`):**
  - `spring.datasource.hikari.minimum-idle=0`: libera conexões ociosas para permitir a hibernação natural do Neon.
  - `spring.datasource.hikari.idle-timeout=60000`: encerra conexões inativas em `60s`, evitando conexões quebradas (*stale connections*).
  - `spring.datasource.hikari.connection-timeout=30000`: aguarda até `30s` pelo handshake de despertar do Neon em todas as rotas.
  - `spring.datasource.hikari.max-lifetime=300000`: renova conexões periodicamente (`5 min`).
- **Separação entre `GET /ping` e `GET /health`:**
  - **`GET /ping` (`backend-admin` e `backend-aluno`):** endpoint público ultraleve que retorna `200 OK` (`{"status":"ok"}`) **sem consultar o banco de dados**, ideal para keep-alive do Render sem acordar o Neon desnecessariamente.
  - **`GET /health` (`backend-admin`):** endpoint público que executa `SELECT 1` no PostgreSQL. Disparado silenciosamente (*fire-and-forget*) ao montar a tela de Login (`Login.tsx`) para aquecer o Neon em segundo plano enquanto o catequista digita as credenciais.
- **Tratamento global `503 Service Unavailable`:** o `TratadorDeErros` em ambos os back-ends mapeia falhas transitórias de conexão (`TransientDataAccessException`, `DataAccessResourceFailureException`, `CannotGetJdbcConnectionException`, `CannotCreateTransactionException` e causas raiz `SQLTransientConnectionException`) para `503` com mensagem amigável em PT-BR.
- **Retry seguro em camadas:**
  - **Webhook do Tally (`TallyWebhookService`):** até 3 tentativas com backoff progressivo configurável (`1000ms`, `2000ms`, `4000ms`) somente em falhas transitórias de conexão, retornando `503` se todas falharem para acionar o reenvio automático do Tally.
  - **Leituras no `frontend-admin` (`src/lib/api.ts`):** executa **1 nova tentativa automática** após `1500ms` exclusivamente para requisições `GET` que falhem com `503` ou erro transitório de rede — nunca repetindo `POST`, `PUT`, `PATCH` ou `DELETE`. Respostas `503` exibem mensagem tranquila em PT-BR (`Login.tsx`, `ApiErrorAlert.tsx` e interceptor Axios).

### 3. Configuração Externalizada com Spring Boot Relaxed Binding

- Credenciais de produção nunca são versionadas no repositório.
- Os arquivos `application.properties` contêm defaults seguros apenas para desenvolvimento local (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `TALLY_WEBHOOK_SECRET`), que são sobrescritos no Render por variáveis de ambiente nativas (ex.: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, `TALLY_WEBHOOK_SECRET`).

### 4. Consultas em Lote Sem N+1 na Listagem de Encontros

- Em `AulaService.listar()`, o resumo de frequência de todos os encontros é montado a partir de **3 consultas agregadas** (`findAllComTurmaOrdenadas`, `findAllAtivasComCatequizandoETurma` e `findAllComCatequizandoEAula`) combinadas em memória por `Map`, eliminando consultas N+1 por turma ou aula.

### 5. Overlays, Drawers e Modais via `createPortal` no `frontend-admin`

- Todos os overlays de tela cheia — `InscritoDrawer`, `CatequizandoDrawer`, `FrequenciaDrawer`, `ComprovanteViewerModal`, `ConfirmModal` e modais de projeção de PIN/cadastro — são renderizados via `createPortal(..., document.body)` com `h-[100dvh] m-0` e trava de rolagem do documento (`useBodyScrollLock`).
- **Motivo:** evita cortes de altura, barras de rolagem duplicadas e problemas de `z-index` causados pelo layout com sidebar fixa (`AppLayout`) e área de conteúdo rolável independente.
- O painel também elimina diálogos nativos do navegador (`window.confirm`, `window.alert`, `window.prompt`), substituindo-os por `ConfirmModal` e `ToastNotification` alinhados ao [DESIGN.md](../DESIGN.md).

### 6. Segurança e Autenticação

- **Autenticação de catequistas (`backend-admin`):** `POST /login` autentica credenciais contra a tabela `catequista` (hash `BCrypt`) e emite um token JWT assinado com `HMAC256` (emissor `Catequiza API`, expiração padrão de `2` horas). O `SecurityFilter` valida o cabeçalho `Authorization: Bearer <token>` em cada requisição, e o `frontend-admin` anexa o token automaticamente via interceptor Axios e protege rotas com `ProtectedRoute`.
- **Observação sobre o estado atual de `SecurityConfig`:** embora o filtro JWT (`SecurityFilter`) e o login estejam operacionais, `SecurityConfig` no `backend-admin` mantém `.anyRequest().permitAll()` na fase atual de integração/desenvolvimento (inclusive porque o protótipo `frontend-aluno` consulta rotas de leitura no backend de `dev`). Antes de endurecer produção, o bloqueio de rotas administrativas via `.authenticated()` deverá ser habilitado em conjunto com a migração completa das consultas públicas para o `backend-aluno`.
- **Webhook Tally.so:** `POST /webhooks/tally` é público por design, mas protegido por assinatura `HMAC-SHA256` em Base64 no cabeçalho `Tally-Signature`, comparada em tempo constante (`MessageDigest.isEqual`) usando `TALLY_WEBHOOK_SECRET`.

---

## Navegação Relacionada

- [README.md](../README.md) — Visão geral e Quick Start
- [DESIGN.md](../DESIGN.md) — Identidade visual carmelita
- [BANCO_DE_DADOS.md](BANCO_DE_DADOS.md) — Modelo ER e migrations Flyway (`V1`–`V6`)
- [INTEGRACAO_TALLY.md](INTEGRACAO_TALLY.md) — Fluxo de pré-matrícula com Tally.so
- [API.md](API.md) — Referência de endpoints REST
- [CI_CD_E_DEPLOY.md](CI_CD_E_DEPLOY.md) — Esteira de CI/CD e deploy no Render
