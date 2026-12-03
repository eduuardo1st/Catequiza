# Backend Admin (`app-catequista/backend-admin`)

API REST Spring Boot (Java 21) da secretaria e dos catequistas da Paróquia Nossa Senhora do Carmo. É o **único módulo responsável pelas migrations Flyway** do banco PostgreSQL compartilhado.

> Para visão geral do monorepo, arquitetura e lista completa de endpoints, consulte o [README raiz](../../README.md) e a pasta [`docs/`](../../docs/ARQUITETURA.md).

---

## Responsabilidades

- Autenticação de catequistas via JWT (`POST /login`).
- Gestão de turmas, catequistas, catequizandos (dossiê completo com filiação e comprovantes) e matrículas.
- Recepção de pré-matrículas do **Tally.so** (`POST /webhooks/tally`) com validação `HMAC-SHA256` e idempotência por `tally_response_id`.
- Triagem da fila de espera (aprovação com criação/sincronização de catequizando + matrícula ativa, recusa e notas internas).
- Ciclo de vida efêmero dos encontros e PIN de chamada (`AO_VIVO` → `ENCERRADA` com invalidação de PIN e consolidação de ausências).
- Evolução estrutural do banco via Flyway (`V1` a `V6`).

---

## Estrutura de Pastas

```text
app-catequista/backend-admin/
├── src/
│   ├── main/
│   │   ├── java/com/catequiza/admin/
│   │   │   ├── config/          # SwaggerConfig, TratadorDeErros, DatabaseHealthRunner
│   │   │   ├── controllers/     # Controllers REST e subpacote dto/
│   │   │   ├── domain/          # Entidades JPA (Aula, Catequista, Catequizando, Chamada, FilaEspera, MatriculaTurma, Turma)
│   │   │   ├── repositories/    # Interfaces Spring Data JPA
│   │   │   ├── security/        # SecurityConfig, SecurityFilter, TokenService, AutenticacaoService
│   │   │   └── services/        # AulaService, FilaEsperaService, TallyWebhookService
│   │   └── resources/
│   │       ├── application.properties
│   │       └── db/migration/    # Migrations Flyway V1..V6 (append-only)
│   └── test/
│       ├── java/com/catequiza/admin/   # Testes de controllers e services
│       └── resources/application.properties   # Configuração H2 em memória (modo PostgreSQL)
├── Dockerfile
├── mvnw / mvnw.cmd
└── pom.xml
```

---

## Comandos Locais

Execute a partir de `app-catequista/backend-admin/`:

```bash
# Subir a API localmente na porta 8080 (requer PostgreSQL em localhost:5432)
./mvnw spring-boot:run

# Executar todos os testes automatizados (usa H2 em memória, sem Docker)
./mvnw -B test

# Gerar pacote JAR sem rodar testes
./mvnw -B package -DskipTests
```

> No Windows PowerShell, substitua `./mvnw` por `.\mvnw.cmd`.

Endpoints úteis locais:
- **Swagger UI:** `http://localhost:8080/swagger-ui/index.html`
- **Health Check:** `http://localhost:8080/health`

---

## Variáveis de Ambiente Específicas

Os defaults de `src/main/resources/application.properties` atendem ao ambiente local. Em nuvem (Render), configure:

| Variável | Propriedade Spring | Uso |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | `spring.datasource.url` | URL JDBC do PostgreSQL (Neon) |
| `SPRING_DATASOURCE_USERNAME` | `spring.datasource.username` | Usuário do banco |
| `SPRING_DATASOURCE_PASSWORD` | `spring.datasource.password` | Senha do banco |
| `JWT_SECRET` | `api.security.token.secret` | Segredo de assinatura JWT (`<seu-segredo-jwt>`) |
| `TALLY_WEBHOOK_SECRET` | `tally.webhook.secret` | Signing secret do webhook Tally.so (`<seu-signing-secret-tally>`) |
| `SPRING_FLYWAY_ENABLED` | `spring.flyway.enabled` | Padrão `true` (exclusivo neste módulo) |

> `spring.datasource.hikari.minimum-idle=0` vem habilitado por padrão para suportar hibernação do Neon.

---

## Documentação Relacionada

- [README Raiz](../../README.md)
- [docs/API.md](../../docs/API.md)
- [docs/BANCO_DE_DADOS.md](../../docs/BANCO_DE_DADOS.md)
- [docs/INTEGRACAO_TALLY.md](../../docs/INTEGRACAO_TALLY.md)
- [docs/CI_CD_E_DEPLOY.md](../../docs/CI_CD_E_DEPLOY.md)
