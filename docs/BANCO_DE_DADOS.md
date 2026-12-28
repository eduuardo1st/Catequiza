# Banco de Dados e Migrations — Catequiza

O **Catequiza** utiliza **PostgreSQL** (hospedado no **Neon** em nuvem e via Docker em desenvolvimento local), versionado exclusivamente pelo **Flyway** dentro de `app-catequista/backend-admin`. Nos testes automatizados de ambos os back-ends, o schema é simulado em memória com **H2** (`MODE=PostgreSQL`).

---

## Modelo Entidade-Relacionamento (Schema Atual pós-`V6`)

```mermaid
erDiagram
    CATEQUISTA ||--o{ TURMA : "coordena"
    TURMA ||--o{ MATRICULA_TURMA : "possui"
    CATEQUIZANDO ||--o{ MATRICULA_TURMA : "vincula-se"
    TURMA ||--o{ AULA : "realiza"
    AULA ||--o{ CHAMADA : "registra"
    CATEQUIZANDO ||--o{ CHAMADA : "responde"
    CATEQUIZANDO |o--o{ FILA_ESPERA : "origem opcional"
    TURMA |o--o{ FILA_ESPERA : "turma alocada"

    CATEQUISTA {
        bigserial id PK
        varchar nome
        varchar telefone
        varchar email UK
        varchar senha
    }

    TURMA {
        bigserial id PK
        bigint catequista_id FK
        varchar nome_turma
        int ano_letivo
    }

    CATEQUIZANDO {
        bigserial matricula PK
        varchar cpf UK "opcional (nullable desde V5)"
        varchar nome
        varchar telefone
        varchar email
        date data_nascimento
        varchar cep
        text endereco_completo
        varchar nome_pai
        varchar estado_civil_pai
        varchar telefone_pai
        varchar nome_mae
        varchar estado_civil_mae
        varchar telefone_mae
        boolean batizado
        text url_certidao_batismo
        boolean primeira_comunhao
        text url_comprovante_comunhao
    }

    MATRICULA_TURMA {
        bigserial id PK
        bigint catequizando_matricula FK
        bigint turma_id FK
        varchar status_matricula
    }

    AULA {
        bigserial id PK
        bigint turma_id FK
        date data
        varchar pin "nullable; único parcial quando ativo"
        timestamp horario_expiracao
        text descricao_conteudo
        varchar status "AO_VIVO ou ENCERRADA"
        timestamp encerrado_em
    }

    CHAMADA {
        bigserial id PK
        bigint aula_id FK
        bigint catequizando_matricula FK
        boolean presente
        varchar status_presenca "PRESENTE, AUSENTE ou JUSTIFICADA"
        timestamp registrado_em
        text observacao
    }

    FILA_ESPERA {
        bigserial id PK
        bigint catequizando_matricula FK "nullable desde V5"
        bigint turma_alocada_id FK "nullable"
        varchar tally_response_id UK "nullable; idempotência webhook"
        timestamp data_envio_tally
        timestamp criado_em
        date data_solicitacao
        varchar status
        varchar sacramento_desejado
        varchar nome_completo
        date data_nascimento
        varchar cep
        text endereco_completo
        varchar email
        varchar telefone_whatsapp
        varchar nome_pai
        varchar estado_civil_pai
        varchar telefone_pai
        varchar nome_mae
        varchar estado_civil_mae
        varchar telefone_mae
        boolean batizado
        text url_certidao_batismo
        boolean primeira_comunhao
        text url_comprovante_comunhao
        text observacoes_internas
    }
```

---

## Histórico Cronológico das Migrations Flyway (`V1` a `V7`)

Todas as migrations residem em [`app-catequista/backend-admin/src/main/resources/db/migration/`](../app-catequista/backend-admin/src/main/resources/db/migration/):

| Versão | Arquivo | Resumo das Alterações |
| --- | --- | --- |
| **V1** | [`V1__init.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V1__init.sql) | Cria as 7 tabelas base (`catequista`, `turma`, `catequizando`, `matricula_turma`, `aula`, `chamada`, `fila_espera`), suas chaves estrangeiras iniciais e a constraint de unicidade `uq_chamada_aula_aluno (aula_id, catequizando_matricula)`. |
| **V2** | [`V2__insert_dados_teste.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V2__insert_dados_teste.sql) | Insere 5 catequizandos iniciais de teste para desenvolvimento. |
| **V3** | [`V3__popular_banco_dados.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V3__popular_banco_dados.sql) | Popula catequistas iniciais (com senha criptografada em BCrypt), turmas dos ciclos 2025 e 2026, catequizandos adicionais, matrículas (`ATIVA` e `CONCLUIDA`), aulas, chamadas e solicitações iniciais na fila de espera. |
| **V4** | [`V4__ajustes_cascata_e_integridade.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V4__ajustes_cascata_e_integridade.sql) | Recria as FKs de `matricula_turma`, `aula`, `chamada` e `fila_espera` com `ON DELETE CASCADE` para integridade na remoção de turmas, aulas ou catequizandos; insere histórico complementar de aulas e chamadas com guarda idempotente (`WHERE NOT EXISTS` e `ON CONFLICT DO NOTHING`). |
| **V5** | [`V5__pre_matricula_tally_e_fila_espera.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V5__pre_matricula_tally_e_fila_espera.sql) | Adapta `catequizando` e `fila_espera` para a pré-matrícula do Tally.so: torna `catequizando.cpf` opcional (`DROP NOT NULL`), amplia `telefone` para `VARCHAR(30)`, adiciona 13 colunas de dossiê (nascimento, CEP, endereço, filiação pai/mãe e comprovantes sacramentais) em `catequizando`; torna `catequizando_matricula` e `sacramento_desejado` opcionais em `fila_espera`, adiciona 21 colunas (incluindo `tally_response_id`, `data_envio_tally`, `observacoes_internas`, `criado_em` e `turma_alocada_id`), cria `uq_fila_espera_tally_response_id`, FK `fk_fila_turma_alocada` (`ON DELETE SET NULL`), preenche registros legados e adiciona `idx_fila_espera_status` e `idx_fila_espera_criado_em`. |
| **V6** | [`V6__ciclo_vida_pin_e_frequencia_aula.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V6__ciclo_vida_pin_e_frequencia_aula.sql) | Implementa o ciclo de vida efêmero do PIN e detalhamento de frequência: garante `aula.pin` nullable, adiciona `aula.status` (`DEFAULT 'ENCERRADA'`) e `aula.encerrado_em`, encerra aulas expiradas limpando o PIN, substitui unicidade global por índice único parcial `uq_aula_pin_ativo`, cria `idx_aula_status` e `idx_aula_turma_data`; adiciona `status_presenca` (`NOT NULL DEFAULT 'PRESENTE'`), `registrado_em` e `observacao` na tabela `chamada`. |
| **V7** | [`V7__popular_dados_completos_teste.sql`](../app-catequista/backend-admin/src/main/resources/db/migration/V7__popular_dados_completos_teste.sql) | Enriquecimento idempotente e carga completa de dados de teste em todas as 7 tabelas e todos os atributos pós-`V6`: +4 catequistas, +6 turmas, enriquecimento dos 20 catequizandos anteriores e +30 novos (com e sem CPF, filiação, endereço e comprovantes imagem/PDF), +45 matrículas (`ATIVA`, `CONCLUIDA`, `TRANCADA`, `TRANSFERIDA`), +28 encontros encerrados (`pin = NULL`) e +2 encontros `AO_VIVO` (`EUC206`, `CRM206`), chamadas (`PRESENTE`, `AUSENTE`, `JUSTIFICADA` com observações) e +22 pré-matrículas simuladas do Tally.so (`PENDENTE`, `ALOCADO`, `REJEITADO`). |

---

## Regras de Integridade, Constraints e Índices

### 1. CPF Opcional e Único Quando Informado (`catequizando.cpf`)

- Desde a `V5`, `catequizando.cpf` é **opcional (`NULL` permitido)** porque a pré-matrícula do Tally.so não exige CPF de crianças e adolescentes.
- Quando informado, mantém restrição `UNIQUE`: no PostgreSQL, múltiplos registros com `cpf IS NULL` convivem normalmente sem violar unicidade, enquanto CPFs duplicados retornam `409 Conflict` via `TratadorDeErros`.
- Na entidade `Catequizando`, strings vazias ou em branco são normalizadas para `null` antes da persistência.

### 2. Índice Único Parcial de PIN Ativo (`uq_aula_pin_ativo`)

```sql
CREATE UNIQUE INDEX uq_aula_pin_ativo ON aula (pin) WHERE pin IS NOT NULL;
```

- Garante que **dois encontros ao vivo nunca compartilhem o mesmo PIN**.
- Permite que todas as aulas encerradas armazenem `pin = NULL`, eliminando qualquer exposição ou reutilização de códigos antigos.

### 3. Idempotência de Pré-Matrícula (`uq_fila_espera_tally_response_id`)

- A coluna `fila_espera.tally_response_id` possui constraint `UNIQUE` e aceita `NULL` (para inscrições manuais criadas diretamente pelo painel ou portal do aluno).
- Retentativas do webhook do Tally.so com o mesmo `responseId` (ou `submissionId`) são reconhecidas pelo banco e pelo `TallyWebhookService` sem duplicar inscrições.

### 4. Unicidade de Frequência por Aluno e Encontro (`uq_chamada_aula_aluno`)

- Constraint `UNIQUE (aula_id, catequizando_matricula)` na tabela `chamada`.
- Impede duplicidade tanto no check-in do aluno por PIN quanto nos ajustes manuais do catequista e na consolidação automática de ausências ao encerrar um encontro.
- `status_presenca` aceita `PRESENTE`, `AUSENTE` ou `JUSTIFICADA` (mantendo o campo booleano `presente` sincronizado: `true` apenas para `PRESENTE`; `false` para `AUSENTE` e `JUSTIFICADA`).

### 5. Exclusão em Cascata e Preservação de Histórico

- `matricula_turma`, `aula`, `chamada` e `fila_espera.catequizando_matricula` utilizam `ON DELETE CASCADE` (`V4`).
- `fila_espera.turma_alocada_id` utiliza `ON DELETE SET NULL` (`V5`), preservando o registro histórico da inscrição na fila mesmo que a turma seja removida posteriormente.

### 6. Índices de Desempenho

| Tabela | Índice | Colunas / Condição | Finalidade |
| --- | --- | --- | --- |
| `fila_espera` | `idx_fila_espera_status` | `(status)` | Filtragem por abas de triagem (`PENDENTE`, `ALOCADO`, `REJEITADO`) |
| `fila_espera` | `idx_fila_espera_criado_em` | `(criado_em)` | Ordenação cronológica por ordem de chegada |
| `aula` | `uq_aula_pin_ativo` | `(pin) WHERE pin IS NOT NULL` | Garantia de unicidade e busca rápida de PIN ativo |
| `aula` | `idx_aula_status` | `(status)` | Separação rápida entre encontros `AO_VIVO` e `ENCERRADA` |
| `aula` | `idx_aula_turma_data` | `(turma_id, data DESC)` | Histórico ordenado de encontros por turma |

---

## Política de Criação de Novas Migrations (Flyway)

1. **Imutabilidade absoluta:** **nunca edite, renomeie ou remova** uma migration já aplicada (`V1` a `V7`). Alterar arquivos antigos invalida o checksum do `flyway_schema_history` e impede a inicialização do `backend-admin`.
2. **Apenas migrations incrementais:** toda mudança de schema deve ser criada em um novo arquivo sequencial em `app-catequista/backend-admin/src/main/resources/db/migration/` seguindo o padrão `V<numero>__<descricao_em_snake_case>.sql` (próxima disponível: `V8__...sql`).
3. **Origem única:** apenas o `backend-admin` executa o Flyway (`spring.flyway.enabled=true`). Nunca habilite Flyway no `backend-aluno`.
4. **Compatibilidade com o `backend-aluno`:** antes de abrir PR com nova migration, verifique se as entidades espelhadas em `app-catequizando/backend-aluno/src/main/java/com/catequiza/aluno/domain/` continuam compatíveis com `spring.jpa.hibernate.ddl-auto=validate` e execute `./mvnw -B test` em ambos os back-ends.
5. **Idempotência em DDL/DML:** prefira cláusulas defensivas (`ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS`) quando aplicável, garantindo robustez em bancos já populados.

---

## Navegação Relacionada

- [ARQUITETURA.md](ARQUITETURA.md) — Shared Database Pattern e entidades espelhadas
- [INTEGRACAO_TALLY.md](INTEGRACAO_TALLY.md) — Mapeamento dos campos do Tally para `fila_espera` e `catequizando`
- [API.md](API.md) — Endpoints que operam sobre essas tabelas
