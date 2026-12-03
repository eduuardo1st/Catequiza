ALTER TABLE catequizando ALTER COLUMN cpf DROP NOT NULL;
ALTER TABLE catequizando ALTER COLUMN telefone TYPE VARCHAR(30);

ALTER TABLE catequizando
    ADD COLUMN IF NOT EXISTS data_nascimento DATE,
    ADD COLUMN IF NOT EXISTS cep VARCHAR(12),
    ADD COLUMN IF NOT EXISTS endereco_completo TEXT,
    ADD COLUMN IF NOT EXISTS nome_pai VARCHAR(255),
    ADD COLUMN IF NOT EXISTS estado_civil_pai VARCHAR(30),
    ADD COLUMN IF NOT EXISTS telefone_pai VARCHAR(30),
    ADD COLUMN IF NOT EXISTS nome_mae VARCHAR(255),
    ADD COLUMN IF NOT EXISTS estado_civil_mae VARCHAR(30),
    ADD COLUMN IF NOT EXISTS telefone_mae VARCHAR(30),
    ADD COLUMN IF NOT EXISTS batizado BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS url_certidao_batismo TEXT,
    ADD COLUMN IF NOT EXISTS primeira_comunhao BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS url_comprovante_comunhao TEXT;

ALTER TABLE fila_espera ALTER COLUMN catequizando_matricula DROP NOT NULL;
ALTER TABLE fila_espera ALTER COLUMN sacramento_desejado DROP NOT NULL;

ALTER TABLE fila_espera
    ADD COLUMN IF NOT EXISTS tally_response_id VARCHAR(100),
    ADD COLUMN IF NOT EXISTS data_envio_tally TIMESTAMP,
    ADD COLUMN IF NOT EXISTS nome_completo VARCHAR(255),
    ADD COLUMN IF NOT EXISTS data_nascimento DATE,
    ADD COLUMN IF NOT EXISTS cep VARCHAR(12),
    ADD COLUMN IF NOT EXISTS endereco_completo TEXT,
    ADD COLUMN IF NOT EXISTS email VARCHAR(255),
    ADD COLUMN IF NOT EXISTS telefone_whatsapp VARCHAR(30),
    ADD COLUMN IF NOT EXISTS nome_pai VARCHAR(255),
    ADD COLUMN IF NOT EXISTS estado_civil_pai VARCHAR(30),
    ADD COLUMN IF NOT EXISTS telefone_pai VARCHAR(30),
    ADD COLUMN IF NOT EXISTS nome_mae VARCHAR(255),
    ADD COLUMN IF NOT EXISTS estado_civil_mae VARCHAR(30),
    ADD COLUMN IF NOT EXISTS telefone_mae VARCHAR(30),
    ADD COLUMN IF NOT EXISTS batizado BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS url_certidao_batismo TEXT,
    ADD COLUMN IF NOT EXISTS primeira_comunhao BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS url_comprovante_comunhao TEXT,
    ADD COLUMN IF NOT EXISTS observacoes_internas TEXT,
    ADD COLUMN IF NOT EXISTS criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS turma_alocada_id BIGINT;

ALTER TABLE fila_espera
    DROP CONSTRAINT IF EXISTS uq_fila_espera_tally_response_id,
    ADD CONSTRAINT uq_fila_espera_tally_response_id UNIQUE (tally_response_id);

ALTER TABLE fila_espera
    DROP CONSTRAINT IF EXISTS fk_fila_turma_alocada,
    ADD CONSTRAINT fk_fila_turma_alocada
        FOREIGN KEY (turma_alocada_id) REFERENCES turma(id) ON DELETE SET NULL;

UPDATE fila_espera f
SET nome_completo = COALESCE(f.nome_completo, c.nome),
    email = COALESCE(f.email, c.email),
    telefone_whatsapp = COALESCE(f.telefone_whatsapp, c.telefone),
    criado_em = COALESCE(f.data_envio_tally, f.data_solicitacao::timestamp, CURRENT_TIMESTAMP)
FROM catequizando c
WHERE f.catequizando_matricula = c.matricula
  AND f.nome_completo IS NULL;

CREATE INDEX IF NOT EXISTS idx_fila_espera_status ON fila_espera (status);
CREATE INDEX IF NOT EXISTS idx_fila_espera_criado_em ON fila_espera (criado_em);
