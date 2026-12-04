# CI/CD, Quality Gates e Deploy — Catequiza

Este documento detalha a esteira de engenharia do monorepo **Catequiza**, cobrindo governança de branches, validação de segurança (Gitleaks), Quality Gates automatizados no GitHub Actions, deploy contínuo no **Render** e configuração de variáveis e secrets.

---

## Fluxo de Branches e Promoção

```mermaid
flowchart LR
    FB["feat/* ou fix/*"] -->|PR| DEV["dev (Desenvolvimento + CD Render)"]
    DEV -->|"PR (validado por validate-pr-source.yml)"| HML["homolog (Homologação)"]
    HML -->|"PR (validado por validate-pr-source.yml)"| MAIN["main (Produção)"]
```

| Branch | Papel | Regra de Origem de PR | Comportamento da Esteira |
| --- | --- | --- | --- |
| `dev` | Desenvolvimento ativo | Qualquer branch `feat/*`, `fix/*`, `chore/*`, `docs/*`, etc. | PR executa CI seletivo (`paths-filter`) + Gitleaks. Push em `dev` executa CI + **Deploy automático no Render** dos módulos alterados. |
| `homolog` | Homologação | **Somente `dev`** (validado por `validate-pr-source.yml`) | PR força execução de **todos os 3 módulos ativos** + Gitleaks + `CI Gate`. |
| `main` | Produção | **Somente `homolog`** (validado por `validate-pr-source.yml`) | PR força execução de **todos os 3 módulos ativos** + Gitleaks + `CI Gate`. |

---

## Workflows Ativos em `.github/workflows/`

A esteira foi consolidada em **dois workflows** oficiais (workflows legados individuais por módulo foram removidos):

### 1. `validate-pr-source.yml` — Governança de Promoção

- **Gatilho:** `pull_request` com destino `homolog` ou `main`.
- **Job `validate-source`:** falha o check caso:
  - destino seja `homolog` e a branch de origem (`github.head_ref`) seja diferente de `dev`;
  - destino seja `main` e a branch de origem seja diferente de `homolog`.

### 2. `ci-cd.yml` — Pipeline Principal (`CI/CD Catequiza`)

- **Gatilhos:** `push` em `dev`, `pull_request` para `dev`, `homolog` ou `main`, e execução manual via `workflow_dispatch`.
- **Concorrência:** cancela execuções em andamento apenas para novos pushes no mesmo Pull Request (`cancel-in-progress: ${{ github.event_name == 'pull_request' }}`), preservando execuções de deploy na branch `dev`.

```mermaid
flowchart TB
    Trigger["Push em dev / PR (dev, homolog, main) / workflow_dispatch"]
    Trigger --> Detect["detect-changes (dorny/paths-filter)"]
    Trigger --> Sec["ci-security (Gitleaks CLI v8.21.2)"]

    Detect --> BA["ci-backend-admin (Java 21 + ./mvnw -B test)"]
    Detect --> BAlu["ci-backend-aluno (Java 21 + ./mvnw -B test)"]
    Detect --> FA["ci-frontend-admin (Node 20 + typecheck, lint, format, test, build)"]

    Detect --> Gate["ci-gate (CI Gate - agregador obrigatório)"]
    Sec --> Gate
    BA --> Gate
    BAlu --> Gate
    FA --> Gate

    Sec --> DepBA["deploy-backend-admin (Docker Hub :dev + Render Hook)"]
    BA --> DepBA

    Sec --> DepFA["deploy-frontend-admin (Render Deploy Hook)"]
    FA --> DepFA

    Sec --> DepBAlu["deploy-backend-aluno (Docker Hub :dev + Render Hook)"]
    BAlu --> DepBAlu
```

#### Detalhamento dos Jobs

| Job | Nome Exibido (Check) | Condição de Execução | Etapas Executadas |
| --- | --- | --- | --- |
| `detect-changes` | `Detectar Modulos Alterados` | Sempre | Usa `dorny/paths-filter@v3` nos caminhos `app-catequista/backend-admin/**`, `app-catequizando/backend-aluno/**` e `app-catequista/frontend-admin/**`. **Força todos como `true`** em `workflow_dispatch` ou em PRs para `homolog`/`main`. |
| `ci-security` | `CI Seguranca (Gitleaks)` | Sempre | Faz checkout completo (`fetch-depth: 0`), instala Gitleaks CLI `8.21.2` e executa `gitleaks detect --source . --verbose --redact`, respeitando automaticamente o [`.gitleaksignore`](../.gitleaksignore) na raiz. |
| `ci-backend-admin` | `CI Backend Admin` | `backend_admin == 'true'` | Configura JDK 21 (Temurin) com cache Maven e executa `./mvnw -B test` (testes com H2 em modo PostgreSQL). |
| `ci-backend-aluno` | `CI Backend Aluno` | `backend_aluno == 'true'` | Configura JDK 21 (Temurin) com cache Maven e executa `./mvnw -B test` (testes com H2 em modo PostgreSQL). |
| `ci-frontend-admin` | `CI Frontend Admin` | `frontend_admin == 'true'` | Configura Node 20 com cache npm e executa `npm ci`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test` (Vitest) e `npm run build` (Vite). |
| `ci-gate` | `CI Gate` | `always()` | Verifica todos os jobs acima; falha se qualquer um terminar em `failure` ou `cancelled`, permitindo que jobs `skipped` por `paths-filter` não bloqueiem PRs em `dev`. |
| `deploy-backend-admin` | `Deploy Backend Admin (dev)` | `push` em `dev` + `backend_admin == 'true'` + `ci-security` e `ci-backend-admin` em `success` | Faz checkout, configura Docker Buildx, autentica no Docker Hub (`DOCKER_USERNAME` / `DOCKER_PASSWORD`), executa build & push de `<DOCKER_USERNAME>/catequiza-backend-admin:dev` com cache GitHub Actions (`type=gha`) a partir de `./app-catequista/backend-admin/Dockerfile` e, somente após sucesso, dispara o Render Deploy Hook (`RENDER_DEPLOY_HOOK_URL_BACKEND_ADMIN` ou `RENDER_DEPLOY_HOOK_BACKEND_ADMIN`). |
| `deploy-frontend-admin` | `Deploy Frontend Admin (dev)` | `push` em `dev` + `frontend_admin == 'true'` + `ci-security` e `ci-frontend-admin` em `success` | Envia `POST` via `curl -fsSL` para o Render Deploy Hook de site estático/Git (`RENDER_DEPLOY_HOOK_FRONTEND_ADMIN` ou `RENDER_DEPLOY_HOOK_URL_FRONTEND_ADMIN`). |
| `deploy-backend-aluno` | `Deploy Backend Aluno (dev)` | `push` em `dev` + `backend_aluno == 'true'` + `ci-security` e `ci-backend-aluno` em `success` | Faz checkout, configura Docker Buildx, autentica no Docker Hub (`DOCKER_USERNAME` / `DOCKER_PASSWORD`), executa build & push de `<DOCKER_USERNAME>/catequiza-backend-aluno:dev` com cache GitHub Actions (`type=gha`) a partir de `./app-catequizando/backend-aluno/Dockerfile` e, somente após sucesso, dispara o Render Deploy Hook (`RENDER_DEPLOY_HOOK_URL_BACKEND_ALUNO` ou `RENDER_DEPLOY_HOOK_BACKEND_ALUNO`). |

> **Observação sobre `frontend-aluno`:** o protótipo estático `app-catequizando/frontend-aluno` (hospedado na Vercel) não faz parte da esteira de CD do Render atualmente.

### 3. Governança de Segredos (`.gitleaksignore`)

O arquivo [`.gitleaksignore`](../.gitleaksignore) na raiz registra exclusivamente **5 fingerprints históricos de falsos positivos** já auditados (chaves de `localStorage` em `frontend-admin/src/services/api.ts` e segredo fictício de teste em `backend-admin/src/test/resources/application.properties`). Qualquer novo segredo real ou string suspeita inserida em novos commits bloqueará `CI Seguranca (Gitleaks)` e o `CI Gate`.

### 4. Atualização de Dependências (Dependabot)

O arquivo [`.github/dependabot.yml`](../.github/dependabot.yml) monitora semanalmente (limite de 5 PRs abertos por ecossistema, sempre mirando `target-branch: dev`):

- Maven em `/app-catequista/backend-admin`
- Maven em `/app-catequizando/backend-aluno`
- npm em `/app-catequista/frontend-admin`
- GitHub Actions em `/`

---

## Variáveis de Ambiente (Render)

> Nunca registre valores reais no repositório. Os exemplos abaixo usam apenas placeholders seguros.

### `backend-admin` (Web Service no Render)

| Variável | Obrigatória | Descrição / Exemplo Seguro |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | Sim (ou `DB_HOST`/`DB_PORT`/`DB_NAME`) | URL JDBC do PostgreSQL (Neon), ex.: `jdbc:postgresql://<host-neon>/<nome-banco>?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` | Sim (ou `DB_USERNAME`) | Usuário do banco PostgreSQL (`<usuario-banco>`) |
| `SPRING_DATASOURCE_PASSWORD` | Sim (ou `DB_PASSWORD`) | Senha do banco PostgreSQL (`<senha-banco>`) |
| `JWT_SECRET` | **Sim (obrigatória em nuvem)** | Chave secreta usada pelo `TokenService` (`api.security.token.secret`) para assinar tokens JWT (`<seu-segredo-jwt-forte>`) |
| `TALLY_WEBHOOK_SECRET` | **Sim (quando Tally ativo)** | Signing secret do webhook do Tally.so (`tally.webhook.secret`) para validar `Tally-Signature` (`<seu-signing-secret-tally>`) |
| `SPRING_FLYWAY_ENABLED` | Opcional (padrão `true`) | Mantém Flyway habilitado exclusivamente no `backend-admin` |
| `PORT` | Gerenciada pelo Render | Porta HTTP injetada pelo ambiente (localmente `8080`) |

### `backend-aluno` (Web Service no Render)

| Variável | Obrigatória | Descrição / Exemplo Seguro |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | Sim (ou `DB_HOST`/`DB_PORT`/`DB_NAME`) | Mesma URL JDBC do banco compartilhado no Neon (`jdbc:postgresql://<host-neon>/<nome-banco>?sslmode=require`) |
| `SPRING_DATASOURCE_USERNAME` | Sim (ou `DB_USERNAME`) | Usuário do banco PostgreSQL (`<usuario-banco>`) |
| `SPRING_DATASOURCE_PASSWORD` | Sim (ou `DB_PASSWORD`) | Senha do banco PostgreSQL (`<senha-banco>`) |
| `SPRING_FLYWAY_ENABLED` | Opcional (padrão `false`) | Deve permanecer **sempre `false`** neste serviço |
| `PORT` | Gerenciada pelo Render | Porta HTTP injetada pelo ambiente (localmente `8081`) |

### `frontend-admin` (Static Site / Web Service no Render)

| Variável | Obrigatória | Descrição / Exemplo Seguro |
| --- | --- | --- |
| `VITE_API_URL` | **Sim** | URL base pública do `backend-admin` (ex.: `https://<servico-backend-admin>.onrender.com`). O cliente `src/lib/api.ts` também aceita `VITE_BACKEND_URL` ou `VITE_API_BASE_URL` como fallback. |

> **Nota sobre build do Vite:** variáveis `VITE_*` são incorporadas em tempo de build (`npm run build`). Sempre dispare um novo deploy após alterar `VITE_API_URL` no Render.

---

## Repository Secrets (GitHub Actions)

Configure em **Settings → Secrets and variables → Actions → Repository secrets**:

| Secret | Obrigatório | Serviço Acionado | Descrição |
| --- | --- | --- | --- |
| `DOCKER_USERNAME` | Sim (para CD dos back-ends) | `backend-admin`, `backend-aluno` | Usuário/namespace do Docker Hub usado para publicar `<DOCKER_USERNAME>/catequiza-backend-admin:dev` e `<DOCKER_USERNAME>/catequiza-backend-aluno:dev` |
| `DOCKER_PASSWORD` | Sim (para CD dos back-ends) | `backend-admin`, `backend-aluno` | Token de acesso ou senha do Docker Hub para `docker/login-action` |
| `RENDER_DEPLOY_HOOK_URL_BACKEND_ADMIN` | Sim (para CD automático) | `backend-admin` | URL de Deploy Hook gerada no Render (`https://api.render.com/deploy/<id-servico-admin>`); aceita também o alias `RENDER_DEPLOY_HOOK_BACKEND_ADMIN` |
| `RENDER_DEPLOY_HOOK_URL_BACKEND_ALUNO` | Sim (para CD automático) | `backend-aluno` | URL de Deploy Hook gerada no Render (`https://api.render.com/deploy/<id-servico-aluno>`); aceita também o alias `RENDER_DEPLOY_HOOK_BACKEND_ALUNO` |
| `RENDER_DEPLOY_HOOK_FRONTEND_ADMIN` | Sim (para CD automático) | `frontend-admin` | URL de Deploy Hook do Static Site no Render (`https://api.render.com/deploy/<id-servico-front>`); aceita também o alias `RENDER_DEPLOY_HOOK_URL_FRONTEND_ADMIN` |

> Se algum secret de Deploy Hook estiver ausente, o passo de disparo registra um aviso (`::warning::`) e encerra sem quebrar o pipeline de CI. Nos back-ends, o Deploy Hook só é disparado (`if: success()`) após a conclusão do `docker build` e `docker push` no Docker Hub.

---

## Guia de Proteção de Branches (`homolog` e `main`)

Para garantir que nenhuma alteração chegue a homologação ou produção sem passar pelos Quality Gates e pela ordem correta de promoção, configure em **Settings → Branches → Branch protection rules** (ou **Rulesets**):

### Regra para `homolog` e `main`

1. **Require a pull request before merging:**
   - Habilitar aprovação mínima de **1 revisor** (`Require approvals: 1`).
   - Habilitar **Dismiss stale pull request approvals when new commits are pushed**.
2. **Require status checks to pass before merging:**
   - Habilitar **Require branches to be up to date before merging**.
   - Marcar os seguintes checks obrigatórios:
     - `CI Gate`
     - `validate-source`
3. **Restrict direct pushes / force pushes:**
   - Bloquear `force push` e deleção de branch.
   - Impedir commits diretos fora de Pull Requests.

### Regra recomendada para `dev`

1. Exigir Pull Request para novas features/correções.
2. Marcar `CI Gate` como status check obrigatório (cobrindo automaticamente `CI Seguranca (Gitleaks)` e todos os módulos alterados pelo PR).
3. Bloquear `force push` e exclusão da branch.

---

## Navegação Relacionada

- [CONTRIBUTING.md](../CONTRIBUTING.md) — Padrões de commit, PR e validação local
- [ARQUITETURA.md](ARQUITETURA.md) — Configuração externalizada e hibernação do Neon
- [INTEGRACAO_TALLY.md](INTEGRACAO_TALLY.md) — Configuração do segredo `TALLY_WEBHOOK_SECRET` no Render
