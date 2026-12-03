import { api } from '../../../lib/api';
import {
  AprovarFilaDTO,
  AtualizarFilaDTO,
  CadastrarFilaDTO,
  FilaEsperaItem,
  FiltrosFilaParams,
  RejeitarFilaDTO,
} from '../types/filaEspera';

export const filaEsperaService = {
  async listar(params?: FiltrosFilaParams): Promise<FilaEsperaItem[]> {
    const response = await api.get<FilaEsperaItem[]>('/fila-espera', { params });
    return response.data;
  },

  async obterPorId(id: number): Promise<FilaEsperaItem> {
    const response = await api.get<FilaEsperaItem>(`/fila-espera/${id}`);
    return response.data;
  },

  async cadastrar(dados: CadastrarFilaDTO): Promise<FilaEsperaItem> {
    const response = await api.post<FilaEsperaItem>('/fila-espera', dados);
    return response.data;
  },

  async atualizarStatus(dados: AtualizarFilaDTO): Promise<FilaEsperaItem> {
    const response = await api.put<FilaEsperaItem>('/fila-espera', dados);
    return response.data;
  },

  async atualizarObservacoes(id: number, observacoesInternas: string): Promise<FilaEsperaItem> {
    const response = await api.patch<FilaEsperaItem>(`/fila-espera/${id}/observacoes`, {
      observacoesInternas,
    });
    return response.data;
  },

  async aprovarEAlocar(id: number, dados: AprovarFilaDTO): Promise<FilaEsperaItem> {
    const response = await api.post<FilaEsperaItem>(`/fila-espera/${id}/aprovar`, dados);
    return response.data;
  },

  async rejeitar(id: number, dados?: RejeitarFilaDTO): Promise<FilaEsperaItem> {
    const response = await api.post<FilaEsperaItem>(`/fila-espera/${id}/rejeitar`, dados || {});
    return response.data;
  },

  async excluir(id: number): Promise<void> {
    await api.delete(`/fila-espera/${id}`);
  },
};
