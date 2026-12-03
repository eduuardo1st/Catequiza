# Contribuindo para o Catequiza

Este guia reúne os acordos técnicos e operacionais para contribuir no monorepo **Catequiza**, mantendo a consistência de código, segurança e qualidade da esteira de CI/CD.

---

## Fluxo de Branches e Pull Requests

O repositório adota três branches de longa duração, promovidas em ordem estrita:

```mermaid
flowchart LR
    Feat["feat/* ou fix/*"] -->|PR| Dev["dev (Desenvolvimento + CD Render)"]
    Dev -->|PR validado| Homolog["homolog (Homologação)"]
    Homolog -->|PR validado| Main["main (Produção)"]
```

- **Entrada de novas mudanças:** crie sua branch a partir de `dev` e abra Pull Request para `dev`.
- **Promoção controlada:** o workflow [`validate-pr-source.yml`](.github/workflows/validate-pr-source.yml) bloqueia PRs fora da ordem:
  - PR para `homolog` deve vir exclusivamente de `dev`.
  - PR para `main` deve vir exclusivamente de `homolog`.
- **Template de PR:** preencha integralmente o [template de Pull Request](.github/PULL_REQUEST_TEMPLATE.md), informando módulos afetados, eventuais migrations Flyway e novas variáveis de ambiente (sempre sem expor valores secretos).

### Nomenclatura de Branches

Padrão: `<tipo>/<descricao-curta-em-kebab-case>`

| Prefixo | Quando usar |
| --- | --- |
| `feat/` | Nova funcionalidade |
| `fix/` | Correção de bug |
| `refactor/` | Refatoração sem mudança de comportamento |
| `docs/` | Atualizações de documentação |
| `test/` | Adição ou melhoria de testes automatizados |
| `chore/` | Manutenção de dependências, configurações ou CI/CD |

---

## Padrão de Commits (Conventional Commits)

Mensagens de commit seguem [Conventional Commits](https://www.conventionalcommits.org/):

```text
<tipo>(<escopo>): <descrição curta no imperativo>
```

**Exemplos:**

- `feat(backend-admin): adicionar endpoint de encerramento de encontro`
- `fix(frontend-admin): corrigir altura do drawer de inscrição`
- `test(backend-aluno): validar rejeição de PIN em aula encerrada`
- `ci: consolidar quality gates no workflow principal`
- `docs: atualizar mapeamento de campos do webhook Tally`

**Escopos recomendados:** `backend-admin`, `frontend-admin`, `backend-aluno`, `frontend-aluno`, `ci`, `docs`.

- Use verbo no **imperativo** (`adicionar`, `corrigir`, `atualizar`).
- Limite a primeira linha a **72 caracteres**.
- Mantenha cada PR focado em uma única entrega coesa.

---

## Padrões de Código e Engenharia

### Política de Zero Comentários em Código-Fonte

Nos arquivos de código-fonte (`.java`, `.ts`, `.tsx`, `.js`, `.css`, `.sql`), **não escreva comentários**. Prefira nomes autoexplicativos para classes, métodos, variáveis, DTOs e componentes. Explicações conceituais, decisões arquiteturais e regras operacionais devem viver na documentação em `docs/`.

### Formatação Global (`.editorconfig`)

O arquivo [`.editorconfig`](.editorconfig) padroniza o repositório:

- Charset `UTF-8`, quebra de linha `LF` e nova linha ao final do arquivo.
- Indentação de **2 espaços** para TypeScript, JavaScript, JSON, YAML, CSS, HTML e Markdown.
- Indentação de **4 espaços** para arquivos Java.

### Front-end (`app-catequista/frontend-admin`)

- **Identidade visual:** siga rigorosamente o contrato definido em [DESIGN.md](DESIGN.md).
- **Linting:** ESLint 10 (`eslint.config.js`) com regras para TypeScript e React Hooks (`react-hooks/rules-of-hooks` em nível `error`).
- **Formatação:** Prettier (`.prettierrc.json` — ponto e vírgula, aspas simples, largura 100, `LF`).
- **Testes unitários:** Vitest (`vitest.config.ts`) para utilitários e regras de domínio no front-end (`src/**/*.test.ts`).
- **Overlays:** drawers e modais devem usar `createPortal(..., document.body)` com bloqueio de scroll (`useBodyScrollLock`) para não dependerem de containers com `overflow` ou `transform`.

### Back-end (`backend-admin` e `backend-aluno`)

- **Java 21** + **Spring Boot 3.3.2** + **Maven Wrapper** (`./mvnw`).
- **Banco de dados compartilhado:** alterações de schema devem ser feitas **exclusivamente** via nova migration incremental Flyway em `app-catequista/backend-admin/src/main/resources/db/migration/` (ex.: `V7__descricao_curta.sql`). **Nunca edite migrations já aplicadas.**
- **Entidades espelhadas:** ao alterar tabelas consumidas pelo portal do aluno, atualize as entidades correspondentes também no `backend-aluno` e valide com os testes dos dois módulos.
- **Segredos:** nunca coloque credenciais, tokens JWT, chaves HMAC ou URLs reais de Deploy Hook no código ou em arquivos de teste/documentação. O CI executa **Gitleaks** em todo o histórico e falha automaticamente se detectar vazamentos.

---

## Checklist Antes de Abrir um Pull Request

1. **Back-end Admin** (se alterado ou em PR para `homolog`/`main`):
   ```bash
   cd app-catequista/backend-admin
   ./mvnw -B test
   ```
2. **Back-end Aluno** (se alterado ou em PR para `homolog`/`main`):
   ```bash
   cd app-catequizando/backend-aluno
   ./mvnw -B test
   ```
3. **Front-end Admin** (se alterado ou em PR para `homolog`/`main`):
   ```bash
   cd app-catequista/frontend-admin
   npm run typecheck
   npm run lint
   npm run format:check
   npm run test
   npm run build
   ```
4. **Banco de Dados:** confirmar que nenhuma migration antiga (`V1`–`V6`) foi modificada e que eventuais mudanças no schema mantêm compatibilidade com `backend-aluno`.
5. **Segurança:** confirmar ausência de segredos hardcoded no diff (Gitleaks).
6. **Documentação:** atualizar `docs/` ou o `README.md` do módulo correspondente sempre que adicionar endpoints, variáveis de ambiente, migrations ou mudar fluxos críticos.

---

## Leituras Recomendadas

- [README.md](README.md) — Visão geral e início rápido
- [DESIGN.md](DESIGN.md) — Sistema de design carmelita
- [docs/ARQUITETURA.md](docs/ARQUITETURA.md) — Arquitetura e decisões técnicas
- [docs/BANCO_DE_DADOS.md](docs/BANCO_DE_DADOS.md) — Schema e política Flyway
- [docs/CI_CD_E_DEPLOY.md](docs/CI_CD_E_DEPLOY.md) — Detalhes da esteira de CI/CD
