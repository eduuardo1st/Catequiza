# Frontend Admin (`app-catequista/frontend-admin`)

Painel administrativo em **React 18 + TypeScript + Vite + Tailwind CSS** utilizado pela secretaria e catequistas da Paróquia Nossa Senhora do Carmo, seguindo integralmente o sistema de design carmelita definido em [DESIGN.md](../../DESIGN.md).

> Para visão geral do projeto, arquitetura e deploy, consulte o [README raiz](../../README.md) e [`docs/ARQUITETURA.md`](../../docs/ARQUITETURA.md).

---

## Responsabilidades

- Autenticação e proteção de rotas administrativas (`Login`, `ProtectedRoute` e interceptor Axios para JWT).
- Gestão de **Turmas** (cards por sacramento, abas de alunos, histórico e abertura/encerramento de encontro).
- Gestão de **Catequizandos** (listagem, criação/edição e dossiê lateral `CatequizandoDrawer` com comprovantes).
- Gestão de **Matrículas** entre catequizandos e turmas.
- **Encontros & Frequência** (`AulaList`, projeção de PIN efêmero em alto contraste, encerramento de encontro e `FrequenciaDrawer` priorizando faltantes com atalho WhatsApp e ajuste manual).
- **Pré-Matrícula & Fila de Espera** (`FilaEsperaList`, `InscritoDrawer`, visualizador `ComprovanteViewerModal` para imagem/PDF, aprovação/alocação e recusa).

---

## Estrutura de Pastas

```text
app-catequista/frontend-admin/
├── src/
│   ├── assets/              # Brasão oficial da Paróquia Nossa Senhora do Carmo
│   ├── components/
│   │   ├── layout/          # AppLayout (sidebar fixa), Sidebar, Header, ProtectedRoute
│   │   └── ui/              # ConfirmModal, ToastNotification
│   ├── features/
│   │   ├── aulas/           # Encontros, PIN efêmero, frequência e testes unitários
│   │   ├── auth/            # Login, contexto e serviço de autenticação
│   │   ├── catequizandos/   # CRUD e CatequizandoDrawer
│   │   ├── fila-espera/     # Triagem Tally.so, InscritoDrawer, comprovantes e testes unitários
│   │   ├── matriculas/      # Gestão de matrículas
│   │   └── turmas/          # Gestão de turmas pastorais
│   ├── hooks/               # useBodyScrollLock
│   ├── lib/api.ts           # Instância Axios, baseURL e interceptors JWT
│   ├── routes/index.tsx     # Definição de rotas React Router
│   ├── services/api.ts      # Agregações de turma, alunos e chamadas
│   └── types/               # Tipos compartilhados
├── .env.example             # Exemplo de variável VITE_API_URL
├── eslint.config.js         # ESLint 10 (flat config + TypeScript + React Hooks + Prettier)
├── .prettierrc.json         # Configuração Prettier
├── vitest.config.ts         # Configuração Vitest
├── Dockerfile               # Build Node 20 -> Nginx Alpine
└── package.json
```

---

## Scripts Locais

Execute a partir de `app-catequista/frontend-admin/` (requer **Node.js 20+**):

```bash
# Instalar dependências reproduzindo o lockfile
npm ci

# Servidor de desenvolvimento (Vite)
npm run dev

# Checagem estática de tipos (TypeScript)
npm run typecheck

# Linting (ESLint)
npm run lint

# Verificar formatação (Prettier)
npm run format:check

# Formatar arquivos automaticamente (Prettier)
npm run format

# Testes unitários (Vitest)
npm run test

# Build de produção (dist/)
npm run build

# Pré-visualizar build de produção
npm run preview
```

---

## Variáveis de Ambiente

Copie [`.env.example`](.env.example) para `.env` em desenvolvimento local:

| Variável | Obrigatória | Padrão Local (`.env.example`) | Descrição |
| --- | --- | --- | --- |
| `VITE_API_URL` | Sim | `http://localhost:8080` | URL base da API `backend-admin`. Em produção no Render, configure com a URL pública do serviço `backend-admin`. |

> `src/lib/api.ts` também aceita `VITE_BACKEND_URL` ou `VITE_API_BASE_URL` como fallback.

---

## Documentação Relacionada

- [README Raiz](../../README.md)
- [DESIGN.md](../../DESIGN.md)
- [CONTRIBUTING.md](../../CONTRIBUTING.md)
- [docs/CI_CD_E_DEPLOY.md](../../docs/CI_CD_E_DEPLOY.md)
