export type FilaStatus =
  | 'PENDENTE'
  | 'ALOCADO'
  | 'APROVADO'
  | 'REJEITADO'
  | 'CHAMADO'
  | 'EM_ANALISE'
  | 'MATRICULADO'
  | 'CONCLUIDA'
  | 'CANCELADO'
  | 'CANCELADA'
  | string;

export type FilaStatusGrupo = 'PENDENTE' | 'ALOCADO' | 'REJEITADO';

export interface FilaEsperaItem {
  id: number;
  matriculaCatequizando?: number | null;
  sacramentoDesejado?: string | null;
  dataSolicitacao?: string | null;
  criadoEm?: string | null;
  status: FilaStatus;
  tallyResponseId?: string | null;
  dataEnvioTally?: string | null;
  nomeCompleto?: string | null;
  nomeCatequizando?: string | null;
  cpfCatequizando?: string | null;
  dataNascimento?: string | null;
  cep?: string | null;
  enderecoCompleto?: string | null;
  email?: string | null;
  telefoneWhatsapp?: string | null;
  telefoneCatequizando?: string | null;
  nomePai?: string | null;
  estadoCivilPai?: string | null;
  telefonePai?: string | null;
  nomeMae?: string | null;
  estadoCivilMae?: string | null;
  telefoneMae?: string | null;
  batizado: boolean;
  urlCertidaoBatismo?: string | null;
  primeiraComunhao: boolean;
  urlComprovanteComunhao?: string | null;
  observacoesInternas?: string | null;
  turmaAlocadaId?: number | null;
  nomeTurmaAlocada?: string | null;
}

export interface CadastrarFilaDTO {
  matriculaCatequizando?: number;
  sacramentoDesejado?: string;
  nomeCompleto?: string;
  dataNascimento?: string;
  cep?: string;
  enderecoCompleto?: string;
  email?: string;
  telefoneWhatsapp?: string;
  nomePai?: string;
  estadoCivilPai?: string;
  telefonePai?: string;
  nomeMae?: string;
  estadoCivilMae?: string;
  telefoneMae?: string;
  batizado?: boolean;
  urlCertidaoBatismo?: string;
  primeiraComunhao?: boolean;
  urlComprovanteComunhao?: string;
  observacoesInternas?: string;
}

export interface AtualizarFilaDTO {
  id: number;
  status: string;
  observacoesInternas?: string;
}

export interface AprovarFilaDTO {
  idTurma: number;
  observacoesInternas?: string;
}

export interface RejeitarFilaDTO {
  observacoesInternas?: string;
}

export interface FiltrosFilaParams {
  status?: string;
  busca?: string;
  batizado?: boolean;
  primeiraComunhao?: boolean;
  ordem?: 'asc' | 'desc';
}
