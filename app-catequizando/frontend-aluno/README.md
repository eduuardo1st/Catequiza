# Frontend Aluno (`app-catequizando/frontend-aluno`)

Portal público do catequizando e das famílias da Paróquia Nossa Senhora do Carmo, construído como interface web estática (HTML5, CSS3 e JavaScript puro) alinhada à identidade visual carmelita de [DESIGN.md](../../DESIGN.md).

> **Status Atual:** **Protótipo estático/mockado hospedado na Vercel**, mantido **fora da esteira de CI/CD do Render** por enquanto. Não há job de deploy automático para este módulo em [`.github/workflows/ci-cd.yml`](../../.github/workflows/ci-cd.yml).

---

## Responsabilidades e Escopo Atual

O portal oferece três abas em `index.html`:

1. **Presença por PIN:** busca do catequizando e envio de código PIN de encontro ao vivo (valida `status === 'AO_VIVO'`, ausência de `encerradoEm` e expiração antes de enviar o registro).
2. **Frequência:** consulta resumida de presenças, faltas e indicador visual de limite no ciclo.
3. **Fila de Espera:** formulário simples para catequizandos já cadastrados solicitarem vaga em outro sacramento.

> **Nota técnica:** nesta etapa de protótipo, a constante `API_URL` no script de `index.html` ainda aponta diretamente para a URL de desenvolvimento do `backend-admin` (`https://catequiza-backend-dev.onrender.com`) para leitura de dados de apoio. A migração futura para uma aplicação SPA dedicada consumindo integralmente o `backend-aluno` habilitará a entrada deste módulo na esteira de CI/CD.

---

## Estrutura de Pastas

```text
app-catequizando/frontend-aluno/
├── assets/
│   └── styles.css           # Estilos carmelitas responsivos do portal
├── Logo/
│   ├── brasao-carmo.png     # Brasão oficial da Paróquia Nossa Senhora do Carmo
│   └── LogoAzul.jpeg        # Asset legado
├── Dockerfile               # Servidor estático Nginx Alpine (porta 80)
└── index.html               # Página única com abas, lógica de validação e fetch
```

---

## Execução Local

Como não há etapa de build ou dependências Node neste protótipo, você pode executá-lo de duas formas a partir de `app-catequizando/frontend-aluno/`:

### Opção 1: Servidor HTTP estático simples

```bash
npx serve .
```

### Opção 2: Container Nginx (via Dockerfile local)

```bash
docker build -t catequiza-frontend-aluno .
docker run -d --name catequiza-frontend-aluno -p 3001:80 catequiza-frontend-aluno
```

Acesse em `http://localhost:3001`.

---

## Variáveis de Ambiente

Este protótipo estático **não consome variáveis de ambiente** em tempo de build ou execução; a URL de destino da API está definida diretamente na constante `API_URL` em [`index.html`](index.html).

---

## Documentação Relacionada

- [README Raiz](../../README.md)
- [DESIGN.md](../../DESIGN.md)
- [docs/ARQUITETURA.md](../../docs/ARQUITETURA.md)
- [docs/CI_CD_E_DEPLOY.md](../../docs/CI_CD_E_DEPLOY.md)
