## Resumo da Alteração

Descreva de forma objetiva o problema resolvido ou a melhoria implementada.

## Fluxo de Promoção

- [ ] `feature/*` ou `fix/*` -> `dev`
- [ ] `dev` -> `homolog`
- [ ] `homolog` -> `main`

## Módulos Afetados

- [ ] `app-catequista/backend-admin`
- [ ] `app-catequista/frontend-admin`
- [ ] `app-catequizando/backend-aluno`
- [ ] `app-catequizando/frontend-aluno`
- [ ] Infraestrutura / CI-CD / Documentação

## Tipo de Mudança

- [ ] Nova funcionalidade (`feat`)
- [ ] Correção de bug (`fix`)
- [ ] Refatoração / Melhoria de UX (`refactor` / `style`)
- [ ] Configuração / CI-CD / Dependências (`chore` / `ci`)

## Banco de Dados (Flyway)

- [ ] Não altera schema do banco de dados
- [ ] Inclui nova migration incremental do Flyway (informe o nome: `V__...sql`)

## Variáveis de Ambiente no Render

- [ ] Nenhuma nova variável necessária
- [ ] Novas variáveis necessárias (liste abaixo sem expor valores secretos):
  - `EXEMPLO_VAR`

## Checklist de Validação

- [ ] `frontend-admin`: `typecheck`, `lint`, `format:check`, `test` e `build` validados
- [ ] `backend-admin`: `./mvnw -B test` passando
- [ ] `backend-aluno`: `./mvnw -B test` passando
- [ ] Sem credenciais, segredos ou tokens hardcoded no diff
