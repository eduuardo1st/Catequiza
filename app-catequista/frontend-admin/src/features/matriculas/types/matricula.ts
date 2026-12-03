export type StatusMatricula = 'ATIVA' | 'TRANCADA' | 'TRANSFERIDA' | 'CONCLUIDA';

export interface DadosCadastroMatricula {
  matriculaCatequizando: number;
  idTurma: number;
  statusMatricula: string;
}

export interface DadosAtualizacaoMatricula {
  id: number;
  statusMatricula: string;
}

export interface DadosDetalhamentoMatricula {
  id: number;
  matriculaCatequizando: number;
  idTurma: number;
  statusMatricula: string;
  nomeCatequizando?: string | null;
  cpfCatequizando?: string | null;
  nomeTurma?: string | null;
  anoLetivoTurma?: number | null;
}

export interface MatriculaComDetalhes extends DadosDetalhamentoMatricula {
  nomeCatequizando?: string | null;
  cpfCatequizando?: string | null;
  nomeTurma?: string | null;
  anoLetivoTurma?: number | null;
}
