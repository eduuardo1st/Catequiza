# Catequiza — Sistema de Gestão de Catequese da Paróquia Nossa Senhora do Carmo

[![CI/CD Catequiza](https://github.com/eduuardo1st/Catequiza/actions/workflows/ci-cd.yml/badge.svg?branch=dev)](https://github.com/eduuardo1st/Catequiza/actions/workflows/ci-cd.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 3.3.2](https://img.shields.io/badge/Spring%20Boot-3.3.2-6DB33F?logo=springboot&logoColor=white)
![React 18 + TypeScript](https://img.shields.io/badge/React%2018-TypeScript-3178C6?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon%20%7C%20Flyway-4169E1?logo=postgresql&logoColor=white)
![Licença MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-AF915D)

Sistema web para gestão pastoral da catequese da **Paróquia Nossa Senhora do Carmo (Arquidiocese de Brasília — Taguatinga Sul)**, projetado com identidade visual carmelita própria (ver [DESIGN.md](DESIGN.md)). Centraliza o cadastro completo de catequizandos, organização de turmas, matrículas, pré-matrícula automatizada via **Tally.so** e controle de frequência em encontros com **PIN efêmero**.

---

## Visão Geral e Status dos Módulos

O repositório é um **monorepo** dividido em dois aplicativos independentes que compartilham o mesmo banco de dados PostgreSQL (*Shared Database Pattern*):

| Módulo | Caminho | Papel | Status Atual | Hospedagem / CD | Documentação Local |
| --- | --- | --- | --- | --- | --- |
| **Backend Admin** | [`app-catequista/backend-admin`](app-catequista/backend-admin) | API REST da secretaria/catequistas, autenticação JWT, webhook do Tally.so e **única origem das migrations Flyway** (porta `8080`) | Ativo (`dev`) | Render (CD automático via Deploy Hook) | [README](app-catequista/backend-admin/README.md) |
| **Frontend Admin** | [`app-catequista/frontend-admin`](app-catequista/frontend-admin) | Painel administrativo React + TypeScript dos catequistas e secretaria | Ativo (`dev`) | Render (CD automático via Deploy Hook) | [README](app-catequista/frontend-admin/README.md) |
| **Backend Aluno** | [`app-catequizando/backend-aluno`](app-catequizando/backend-aluno) | API REST pública de check-in de presença por PIN e solicitação de fila de espera (porta `8081`, Flyway desabilitado) | Ativo (`dev`) | Render (CD automático via Deploy Hook) | [README](app-catequizando/backend-aluno/README.md) |
| **Frontend Aluno** | [`app-catequizando/frontend-aluno`](app-catequizando/frontend-aluno) | Portal público do catequizando (HTML/CSS/JS estático) | **Protótipo estático/mockado** | Vercel (fora da esteira de CD do Render) | [README](app-catequizando/frontend-aluno/README.md) |

---

## Principais Funcionalidades

- **Gestão de Turmas Pastorais:** criação, edição, exclusão e consulta de turmas por ciclo/ano letivo, catequista responsável, alunos matriculados e histórico de encontros.
- **Cadastro Completo de Catequizandos:** ficha completa com CPF opcional, data de nascimento, endereço/CEP, filiação (pai e mãe, estado civil e WhatsApp), histórico sacramental (Batismo e 1ª Comunhão) e visualização em tela cheia de comprovantes (imagem com zoom ou PDF).
- **Matrículas:** vínculo de catequizandos a turmas com controle de status (`ATIVA`, `CONCLUIDA`, `TRANCADA`, `TRANSFERIDA`).
- **Pré-Matrícula & Fila de Espera integrada ao Tally.so:** recepção automática de inscrições via `POST /webhooks/tally` com validação criptográfica `HMAC-SHA256` (`Tally-Signature`), idempotência por `tally_response_id`, triagem por ordem de chegada, notas internas, aprovação com criação/sincronização automática de catequizando + matrícula ativa ou recusa.
- **Encontros & Frequência com PIN Efêmero:** abertura de encontro ao vivo (`AO_VIVO`) com PIN temporário de 6 caracteres e projeção em alto contraste; ao encerrar (`ENCERRADA`), o PIN é imediatamente invalidado (`NULL` no banco), as ausências são consolidadas automaticamente e o painel prioriza a conferência de faltantes com contato rápido via WhatsApp e ajuste manual (`PRESENTE`, `AUSENTE`, `JUSTIFICADA`).

---

## Arquitetura em Alto Nível

```mermaid
flowchart LR
    Catequista["Catequista / Secretaria"] -->|HTTPS| FrontAdmin["frontend-admin (React + Vite)"]
    FrontAdmin -->|REST + JWT| BackAdmin["backend-admin (Spring Boot :8080)"]
    Tally["Tally.so (Pré-Matrícula)"] -->|Webhook HMAC-SHA256| BackAdmin

    Aluno["Catequizando / Família"] -->|HTTPS| FrontAluno["frontend-aluno (Protótipo Vercel)"]
    FrontAluno -->|REST| BackAluno["backend-aluno (Spring Boot :8081)"]

    BackAdmin -->|Leitura, Escrita e Flyway| DB[("PostgreSQL (Neon)")]
    BackAluno -->|Leitura e Escrita| DB
```

Para aprofundar decisões arquiteturais, estrutura de pastas e padrão de entidades espelhadas, consulte [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

---

## Stack Tecnológica

| Camada | Tecnologias |
| --- | --- |
| **Back-end** | Java 21, Spring Boot 3.3.2, Spring Data JPA, Spring Security, Spring Validation, Auth0 `java-jwt` 4.4.0, Springdoc OpenAPI 2.6.0, Maven Wrapper (`mvnw`) |
| **Banco de Dados e Migrações** | PostgreSQL (Neon em nuvem; PostgreSQL 16 via Docker localmente), Flyway 11.8.2 (exclusivo no `backend-admin`), H2 em memória para testes automatizados |
| **Front-end Admin** | React 18.3, TypeScript 5.7, Vite 6, Tailwind CSS 3.4, React Router DOM 6, Axios, Lucide React |
| **Qualidade Front-end** | ESLint 10 (flat config), Prettier 3, Vitest 3.2, TypeScript `tsc --noEmit` |
| **Protótipo Front-end Aluno** | HTML5, CSS3 e JavaScript estático (Nginx Alpine no container local / Vercel em nuvem) |
| **Integração Externa** | Tally.so Webhooks (`HMAC-SHA256` em `Tally-Signature`) |
| **CI/CD e Segurança** | GitHub Actions (`ci-cd.yml`, `validate-pr-source.yml`), Docker Hub (`:dev`), Gitleaks CLI + `.gitleaksignore`, Dependabot, Render Deploy Hooks |

---

## Início Rápido (Quick Start)

### Pré-requisitos

- **Java 21 (JDK)** — ex.: Eclipse Temurin 21
- **Node.js 20+** e **npm**
- **PostgreSQL 16** (local ou via Docker)
- **Git**

### 1. Clonar o repositório

```bash
git clone https://github.com/eduuardo1st/Catequiza.git
cd Catequiza
git checkout dev
```

### 2. Subir o PostgreSQL local (Docker)

```bash
docker run -d \
  --name catequiza-db \
  -e POSTGRES_DB=catequiza-test \
  -e POSTGRES_USER=catequiza \
  -e POSTGRES_PASSWORD=catequiza \
  -p 5432:5432 \
  postgres:16-alpine
```

> As credenciais acima correspondem aos valores padrão de desenvolvimento nos arquivos `application.properties`. Ao iniciar o `backend-admin`, o Flyway executa automaticamente as migrations `V1` a `V6`.

### 3. Executar o `backend-admin` (porta `8080`)

```bash
cd app-catequista/backend-admin
./mvnw spring-boot:run
```

Swagger UI disponível em `http://localhost:8080/swagger-ui/index.html` e health check em `http://localhost:8080/health`.

### 4. Executar o `backend-aluno` (porta `8081`)

> Inicie o `backend-admin` primeiro para garantir que o Flyway já aplicou todas as migrations no banco compartilhado.

```bash
cd app-catequizando/backend-aluno
./mvnw spring-boot:run
```

Swagger UI disponível em `http://localhost:8081/swagger-ui/index.html`.

### 5. Executar o `frontend-admin` (Vite)

```bash
cd app-catequista/frontend-admin
cp .env.example .env
npm ci
npm run dev
```

> No Windows PowerShell, use `Copy-Item .env.example .env`. O arquivo `.env.example` aponta `VITE_API_URL=http://localhost:8080`.

### 6. Executar testes e validações localmente

Os testes dos back-ends utilizam banco **H2 em memória** (modo PostgreSQL) e não exigem container Docker ativo:

```bash
# Backend Admin (Maven + JUnit)
cd app-catequista/backend-admin
./mvnw -B test

# Backend Aluno (Maven + JUnit)
cd app-catequizando/backend-aluno
./mvnw -B test

# Frontend Admin (Quality Gate completo)
cd app-catequista/frontend-admin
npm run typecheck
npm run lint
npm run format:check
npm run test
npm run build
```

---

## Índice de Documentação

### Documentação Geral e Design

| Documento | Descrição |
| --- | --- |
| [DESIGN.md](DESIGN.md) | Fonte única de verdade da identidade visual carmelita (paleta, tipografia, espaçamento, componentes e acessibilidade) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Fluxo de branches, Conventional Commits, padrões de código, política de zero comentários e checklist de PR |
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Estrutura do monorepo, *Shared Database Pattern*, decisões arquiteturais e diagrama de componentes |
| [docs/BANCO_DE_DADOS.md](docs/BANCO_DE_DADOS.md) | Diagrama ER (pós-`V6`), histórico cronológico das migrations `V1`–`V6`, regras de integridade e política Flyway |
| [docs/INTEGRACAO_TALLY.md](docs/INTEGRACAO_TALLY.md) | Guia operacional da pré-matrícula via Tally.so, validação `HMAC-SHA256`, mapeamento de campos e configuração |
| [docs/API.md](docs/API.md) | Referência dos endpoints REST do `backend-admin` e `backend-aluno`, autenticação e códigos de resposta |
| [docs/CI_CD_E_DEPLOY.md](docs/CI_CD_E_DEPLOY.md) | Esteira GitHub Actions, Gitleaks, Render Deploy Hooks, tabela de variáveis/secrets e proteção de branches |

### Documentação por Módulo

- [`app-catequista/backend-admin/README.md`](app-catequista/backend-admin/README.md)
- [`app-catequista/frontend-admin/README.md`](app-catequista/frontend-admin/README.md)
- [`app-catequizando/backend-aluno/README.md`](app-catequizando/backend-aluno/README.md)
- [`app-catequizando/frontend-aluno/README.md`](app-catequizando/frontend-aluno/README.md)

---

## Licença

Distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais detalhes.
