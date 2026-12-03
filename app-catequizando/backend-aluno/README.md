# Backend Aluno (`app-catequizando/backend-aluno`)

API REST Spring Boot (Java 21) dedicada aos fluxos públicos dos catequizandos, isolando picos de acesso (como check-in simultâneo por PIN) do painel da secretaria. Compartilha o mesmo PostgreSQL do `backend-admin`, com **Flyway obrigatoriamente desabilitado**.

> Para contexto do *Shared Database Pattern* e documentação completa da API, consulte o [README raiz](../../README.md), [`docs/ARQUITETURA.md`](../../docs/ARQUITETURA.md) e [`docs/API.md`](../../docs/API.md).

---

## Responsabilidades

- Registrar presença de catequizandos via PIN efêmero (`POST /chamadas`), validando que o encontro está `AO_VIVO`, não foi encerrado (`encerradoEm == null`) e está dentro do prazo (`horarioExpiracao`).
- Receber solicitações públicas de fila de espera para catequizandos já cadastrados (`POST /fila-espera`).
- Operar com `spring.flyway.enabled=false` e `spring.jpa.hibernate.ddl-auto=validate`, garantindo compatibilidade estrita com o schema gerenciado pelo `backend-admin`.

---

## Estrutura de Pastas

```text
app-catequizando/backend-aluno/
├── src/
│   ├── main/
│   │   ├── java/com/catequiza/aluno/
│   │   │   ├── config/          # SwaggerConfig, TratadorDeErros
│   │   │   ├── controllers/     # ChamadaController, FilaEsperaController, RootController e dto/
│   │   │   ├── domain/          # Entidades JPA espelhadas do banco compartilhado
│   │   │   ├── repositories/    # AulaRepository, CatequizandoRepository, ChamadaRepository, FilaEsperaRepository
│   │   │   └── security/        # SecurityConfig (STATELESS + CORS)
│   │   └── resources/
│   │       └── application.properties
│   └── test/
│       ├── java/com/catequiza/aluno/   # ChamadaControllerTest (validação de PIN ativo/encerrado/expirado)
│       └── resources/application.properties   # Configuração H2 em memória (modo PostgreSQL)
├── Dockerfile
├── mvnw / mvnw.cmd
└── pom.xml
```

---

## Comandos Locais

Execute a partir de `app-catequizando/backend-aluno/`:

```bash
# Subir a API localmente na porta 8081 (inicie o backend-admin antes para rodar o Flyway)
./mvnw spring-boot:run

# Executar testes automatizados (usa H2 em memória, sem Docker)
./mvnw -B test

# Gerar pacote JAR sem rodar testes
./mvnw -B package -DskipTests
```

> No Windows PowerShell, substitua `./mvnw` por `.\mvnw.cmd`.

- **Swagger UI local:** `http://localhost:8081/swagger-ui/index.html`

---

## Variáveis de Ambiente Específicas

Os defaults de `src/main/resources/application.properties` apontam para o banco local (`localhost:5432/catequiza-test`). Em nuvem (Render), configure:

| Variável | Propriedade Spring | Uso |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | `spring.datasource.url` | Mesma URL JDBC do PostgreSQL (Neon) usada no `backend-admin` |
| `SPRING_DATASOURCE_USERNAME` | `spring.datasource.username` | Usuário do banco |
| `SPRING_DATASOURCE_PASSWORD` | `spring.datasource.password` | Senha do banco |
| `SPRING_FLYWAY_ENABLED` | `spring.flyway.enabled` | Deve permanecer **`false`** |

> `spring.datasource.hikari.minimum-idle=0` vem habilitado por padrão para suportar hibernação do Neon.

---

## Documentação Relacionada

- [README Raiz](../../README.md)
- [docs/ARQUITETURA.md](../../docs/ARQUITETURA.md)
- [docs/BANCO_DE_DADOS.md](../../docs/BANCO_DE_DADOS.md)
- [docs/API.md](../../docs/API.md)
- [docs/CI_CD_E_DEPLOY.md](../../docs/CI_CD_E_DEPLOY.md)
