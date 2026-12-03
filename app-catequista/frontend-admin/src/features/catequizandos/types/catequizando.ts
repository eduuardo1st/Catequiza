export interface DadosCadastroCatequizando {
  nome: string;
  cpf?: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string;
  cep?: string;
  enderecoCompleto?: string;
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
}

export interface DadosAtualizacaoCatequizando {
  matricula: number;
  nome: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string | null;
  cep?: string;
  enderecoCompleto?: string;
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
}

export interface DadosDetalhamentoCatequizando {
  matricula: number;
  cpf?: string | null;
  nome: string;
  telefone?: string | null;
  email?: string | null;
  dataNascimento?: string | null;
  cep?: string | null;
  enderecoCompleto?: string | null;
  nomePai?: string | null;
  estadoCivilPai?: string | null;
  telefonePai?: string | null;
  nomeMae?: string | null;
  estadoCivilMae?: string | null;
  telefoneMae?: string | null;
  batizado?: boolean;
  urlCertidaoBatismo?: string | null;
  primeiraComunhao?: boolean;
  urlComprovanteComunhao?: string | null;
}
