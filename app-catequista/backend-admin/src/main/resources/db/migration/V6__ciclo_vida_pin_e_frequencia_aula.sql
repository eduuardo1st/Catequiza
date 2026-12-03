ALTER TABLE aula ALTER COLUMN pin DROP NOT NULL;

ALTER TABLE aula
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'ENCERRADA',
    ADD COLUMN IF NOT EXISTS encerrado_em TIMESTAMP;

UPDATE aula
SET status = 'AO_VIVO',
    encerrado_em = NULL
WHERE horario_expiracao IS NOT NULL
  AND horario_expiracao > CURRENT_TIMESTAMP
  AND pin IS NOT NULL;

UPDATE aula
SET status = 'ENCERRADA',
    pin = NULL,
    encerrado_em = COALESCE(encerrado_em, horario_expiracao, CURRENT_TIMESTAMP)
WHERE status <> 'AO_VIVO'
   OR horario_expiracao IS NULL
   OR horario_expiracao <= CURRENT_TIMESTAMP
   OR pin IS NULL;

ALTER TABLE aula DROP CONSTRAINT IF EXISTS aula_pin_key;
ALTER TABLE aula DROP CONSTRAINT IF EXISTS uq_aula_pin;
DROP INDEX IF EXISTS uq_aula_pin_ativo;
CREATE UNIQUE INDEX uq_aula_pin_ativo ON aula (pin) WHERE pin IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_aula_status ON aula (status);
CREATE INDEX IF NOT EXISTS idx_aula_turma_data ON aula (turma_id, data DESC);

ALTER TABLE chamada
    ADD COLUMN IF NOT EXISTS status_presenca VARCHAR(20),
    ADD COLUMN IF NOT EXISTS registrado_em TIMESTAMP,
    ADD COLUMN IF NOT EXISTS observacao TEXT;

UPDATE chamada
SET status_presenca = CASE WHEN presente THEN 'PRESENTE' ELSE 'AUSENTE' END
WHERE status_presenca IS NULL;

ALTER TABLE chamada ALTER COLUMN status_presenca SET NOT NULL;
ALTER TABLE chamada ALTER COLUMN status_presenca SET DEFAULT 'PRESENTE';
