import { api } from '../../../lib/api';
import {
  DadosAjustePresenca,
  DadosAtualizacaoAula,
  DadosCadastroAula,
  DadosDetalhamentoAula,
  DadosFrequenciaAula,
} from '../types/aula';

export const aulaService = {
  async listar(): Promise<DadosDetalhamentoAula[]> {
    const response = await api.get<DadosDetalhamentoAula[]>('/aulas');
    return response.data;
  },

  async obterPorId(id: number): Promise<DadosDetalhamentoAula> {
    const response = await api.get<DadosDetalhamentoAula>(`/aulas/${id}`);
    return response.data;
  },

  async obterFrequencia(id: number): Promise<DadosFrequenciaAula> {
    const response = await api.get<DadosFrequenciaAula>(`/aulas/${id}/frequencia`);
    return response.data;
  },

  async cadastrar(dados: DadosCadastroAula): Promise<DadosDetalhamentoAula> {
    const response = await api.post<DadosDetalhamentoAula>('/aulas', dados);
    return response.data;
  },

  async atualizar(dados: DadosAtualizacaoAula): Promise<DadosDetalhamentoAula> {
    const response = await api.put<DadosDetalhamentoAula>('/aulas', dados);
    return response.data;
  },

  async encerrar(id: number): Promise<DadosDetalhamentoAula> {
    const response = await api.put<DadosDetalhamentoAula>(`/aulas/${id}/encerrar`);
    return response.data;
  },

  async ajustarPresenca(
    aulaId: number,
    catequizandoId: number,
    dados: DadosAjustePresenca
  ): Promise<DadosFrequenciaAula> {
    const response = await api.put<DadosFrequenciaAula>(
      `/aulas/${aulaId}/frequencia/${catequizandoId}`,
      dados
    );
    return response.data;
  },

  async excluir(id: number): Promise<void> {
    await api.delete(`/aulas/${id}`);
  },
};
