export type StatusAula = 'AO_VIVO' | 'ENCERRADA';

export type StatusPresenca = 'PRESENTE' | 'AUSENTE' | 'JUSTIFICADA';

export interface DadosCadastroAula {
  idTurma: number;
  data: string;
  descricaoConteudo?: string;
  minutosValidade?: number;
}

export interface DadosAtualizacaoAula {
  id: number;
  data?: string;
  descricaoConteudo?: string;
  status?: StatusAula;
}

export interface DadosDetalhamentoAula {
  id: number;
  idTurma: number;
  turmaNome?: string | null;
  anoLetivoTurma?: number | null;
  data: string;
  pin: string | null;
  horarioExpiracao: string | null;
  encerradoEm?: string | null;
  status?: StatusAula;
  descricaoConteudo: string | null;
  totalMatriculados?: number;
  totalPresentes?: number;
  totalAusentes?: number;
  taxaPresenca?: number;
  nomesAusentesResumo?: string[];
}

export interface DadosFrequenciaAluno {
  catequizandoId: number;
  nomeCompleto: string;
  statusPresenca: StatusPresenca;
  horarioRegistro: string | null;
  telefoneWhatsapp: string | null;
  telefoneResponsavel: string | null;
  nomeResponsavel: string | null;
  observacao: string | null;
}

export interface DadosFrequenciaAula {
  aula: DadosDetalhamentoAula;
  ausentes: DadosFrequenciaAluno[];
  presentes: DadosFrequenciaAluno[];
}

export interface DadosAjustePresenca {
  statusPresenca?: StatusPresenca;
  presente?: boolean;
  observacao?: string;
}

export interface AulaComDetalhes extends DadosDetalhamentoAula {
  nomeTurma: string;
  isAtiva: boolean;
  totalMatriculados: number;
  totalPresentes: number;
  totalAusentes: number;
  taxaPresenca: number;
  nomesAusentesResumo: string[];
}
