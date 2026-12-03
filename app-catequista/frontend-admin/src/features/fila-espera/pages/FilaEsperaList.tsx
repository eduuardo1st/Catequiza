import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Search,
  RefreshCw,
  CheckCircle2,
  Layers,
  Inbox,
  Plus,
  Paperclip,
  MessageCircle,
  ArrowUpDown,
  FileCheck2,
  Eye,
  X,
} from 'lucide-react';
import { filaEsperaService } from '../services/filaEsperaService';
import { turmaService } from '../../turmas/services/turmaService';
import { DadosDetalhamentoTurma } from '../../turmas/types/turma';
import { FilaEsperaItem } from '../types/filaEspera';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import { InscritoDrawer } from '../components/InscritoDrawer';
import { NovaSolicitacaoModal } from '../components/NovaSolicitacaoModal';
import {
  calcularIdade,
  formatarDataHoraBR,
  gerarLinkWhatsApp,
  normalizarStatusGrupo,
  obterNomeInscrito,
  obterTelefoneInscrito,
  obterTimestampFila,
  possuiComprovante,
} from '../utils/filaHelpers';

type FiltroStatusKey = 'PENDENTE' | 'TODOS' | 'ALOCADO' | 'REJEITADO';
type FiltroSacramentoKey = 'TODOS' | 'BATIZADO' | 'NAO_BATIZADO' | 'COM_COMUNHAO' | 'SEM_COMUNHAO';

interface ToastState {
  tipo: 'success' | 'error';
  mensagem: string;
}

const STATUS_STYLE: Record<'PENDENTE' | 'ALOCADO' | 'REJEITADO', { label: string; cls: string }> = {
  PENDENTE: {
    label: 'Pendente',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  ALOCADO: {
    label: 'Alocado',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  REJEITADO: {
    label: 'Recusado',
    cls: 'bg-red-50 text-red-800 border-red-200',
  },
};

export const FilaEsperaList: React.FC = () => {
  const [solicitacoes, setSolicitacoes] = useState<FilaEsperaItem[]>([]);
  const [turmas, setTurmas] = useState<DadosDetalhamentoTurma[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<any>(null);

  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatusKey>('PENDENTE');
  const [filtroSacramento, setFiltroSacramento] = useState<FiltroSacramentoKey>('TODOS');
  const [apenasComComprovantes, setApenasComComprovantes] = useState(false);
  const [ordemChegada, setOrdemChegada] = useState<'asc' | 'desc'>('asc');

  const [inscritoSelecionadoId, setInscritoSelecionadoId] = useState<number | null>(null);
  const [isNovaModalOpen, setIsNovaModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const exibirToast = (tipo: 'success' | 'error', mensagem: string) => {
    setToast({ tipo, mensagem });
    setTimeout(() => {
      setToast((atual) => (atual?.mensagem === mensagem ? null : atual));
    }, 4000);
  };

  const carregarDados = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [filaData, turmasData] = await Promise.all([
        filaEsperaService.listar({ ordem: 'asc' }),
        turmaService.listar().catch(() => []),
      ]);
      setSolicitacoes(filaData);
      setTurmas(turmasData);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const mapaPosicaoFila = useMemo(() => {
    const ordenadosAsc = [...solicitacoes].sort((a, b) => {
      const diff = obterTimestampFila(a) - obterTimestampFila(b);
      return diff !== 0 ? diff : a.id - b.id;
    });
    const mapa = new Map<number, number>();
    ordenadosAsc.forEach((item, idx) => mapa.set(item.id, idx + 1));
    return mapa;
  }, [solicitacoes]);

  const metricas = useMemo(() => {
    const total = solicitacoes.length;
    const pendentes = solicitacoes.filter(
      (s) => normalizarStatusGrupo(s.status) === 'PENDENTE'
    ).length;
    const alocados = solicitacoes.filter(
      (s) => normalizarStatusGrupo(s.status) === 'ALOCADO'
    ).length;
    const comComprovantes = solicitacoes.filter((s) => possuiComprovante(s)).length;
    return { total, pendentes, alocados, comComprovantes };
  }, [solicitacoes]);

  const solicitacoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    const filtradas = solicitacoes.filter((item) => {
      const grupo = normalizarStatusGrupo(item.status);
      if (filtroStatus !== 'TODOS' && grupo !== filtroStatus) {
        return false;
      }

      if (apenasComComprovantes && !possuiComprovante(item)) {
        return false;
      }

      if (filtroSacramento === 'BATIZADO' && !item.batizado) return false;
      if (filtroSacramento === 'NAO_BATIZADO' && item.batizado) return false;
      if (filtroSacramento === 'COM_COMUNHAO' && !item.primeiraComunhao) return false;
      if (filtroSacramento === 'SEM_COMUNHAO' && item.primeiraComunhao) return false;

      if (!termo) return true;

      const camposBusca = [
        obterNomeInscrito(item),
        item.nomePai || '',
        item.nomeMae || '',
        item.email || '',
        obterTelefoneInscrito(item) || '',
        item.telefonePai || '',
        item.telefoneMae || '',
        item.sacramentoDesejado || '',
      ];
      return camposBusca.some((c) => c.toLowerCase().includes(termo));
    });

    return filtradas.sort((a, b) => {
      const diff = obterTimestampFila(a) - obterTimestampFila(b);
      const cmp = diff !== 0 ? diff : a.id - b.id;
      return ordemChegada === 'asc' ? cmp : -cmp;
    });
  }, [solicitacoes, busca, filtroStatus, filtroSacramento, apenasComComprovantes, ordemChegada]);

  const inscritoSelecionado = useMemo(
    () => solicitacoes.find((item) => item.id === inscritoSelecionadoId) || null,
    [solicitacoes, inscritoSelecionadoId]
  );

  const atualizarItemLocal = (atualizado: FilaEsperaItem) => {
    setSolicitacoes((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)));
  };

  const handleSalvarObservacoes = async (id: number, observacoes: string) => {
    const atualizado = await filaEsperaService.atualizarObservacoes(id, observacoes);
    atualizarItemLocal(atualizado);
    exibirToast('success', 'Observações internas salvas com sucesso.');
  };

  const handleAprovarEAlocar = async (id: number, idTurma: number, observacoes: string) => {
    const atualizado = await filaEsperaService.aprovarEAlocar(id, {
      idTurma,
      observacoesInternas: observacoes,
    });
    atualizarItemLocal(atualizado);
    const turmaNome =
      atualizado.nomeTurmaAlocada ||
      turmas.find((t) => t.id === idTurma)?.nomeTurma ||
      'turma selecionada';
    exibirToast(
      'success',
      `${obterNomeInscrito(atualizado)} aprovado(a) e alocado(a) em ${turmaNome}.`
    );
    setInscritoSelecionadoId(null);
  };

  const handleRejeitar = async (id: number, observacoes: string) => {
    const atualizado = await filaEsperaService.rejeitar(id, {
      observacoesInternas: observacoes,
    });
    atualizarItemLocal(atualizado);
    exibirToast(
      'success',
      `Pré-matrícula de ${obterNomeInscrito(atualizado)} recusada e arquivada.`
    );
    setInscritoSelecionadoId(null);
  };

  const handleReabrir = async (id: number) => {
    const atualizado = await filaEsperaService.atualizarStatus({ id, status: 'PENDENTE' });
    atualizarItemLocal(atualizado);
    exibirToast('success', 'Inscrição reaberta para triagem pendente.');
  };

  const renderBadgeSacramento = (
    rotulo: string,
    possui: boolean,
    urlComprovante?: string | null
  ) => {
    const temAnexo = Boolean(urlComprovante && urlComprovante.trim());
    if (possui && temAnexo) {
      return (
        <span
          title={`${rotulo}: comprovante anexado`}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
        >
          <Paperclip className="w-3 h-3 text-emerald-700" />
          <span>{rotulo}</span>
        </span>
      );
    }
    if (possui) {
      return (
        <span
          title={`${rotulo}: informado sem comprovante anexado`}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gold-100 text-gold-800 border border-gold-300"
        >
          <span>{rotulo}</span>
        </span>
      );
    }
    return (
      <span
        title={`${rotulo}: não possui`}
        className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-carmel-100/70 text-carmel-500 border border-carmel-200"
      >
        Sem {rotulo}
      </span>
    );
  };

  return (
    <>
      <div className="space-y-6 animate-fadeIn pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight flex items-center gap-2.5">
              <Inbox className="w-6 h-6 text-gold-600 shrink-0" />
              <span>Pré-Matrícula & Fila de Espera</span>
            </h1>
            <p className="text-sm text-carmel-600 mt-1">
              Triagem por ordem de chegada das inscrições recebidas pelo formulário da paróquia.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={carregarDados}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white hover:bg-carmel-100 text-carmel-800 text-xs font-semibold transition-colors border border-carmel-200 shadow-card disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-gold-700' : ''}`}
              />
              <span>Atualizar</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNovaModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Pré-Matrícula</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
          <button
            type="button"
            onClick={() => {
              setFiltroStatus('TODOS');
              setApenasComComprovantes(false);
            }}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroStatus === 'TODOS' && !apenasComComprovantes
                ? 'border-carmel-800 ring-1 ring-carmel-800/20'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-carmel-600 text-[11px] font-semibold uppercase tracking-wider">
              <span>Total na Fila</span>
              <Layers className="w-4 h-4 text-carmel-400" />
            </div>
            <div className="mt-1.5 font-sans text-2xl font-bold text-carmel-950">
              {metricas.total}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setFiltroStatus('PENDENTE');
              setApenasComComprovantes(false);
            }}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroStatus === 'PENDENTE' && !apenasComComprovantes
                ? 'border-amber-500 ring-1 ring-amber-500/25'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-amber-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Pendentes</span>
              <Clock className="w-4 h-4 text-amber-700" />
            </div>
            <div className="mt-1.5 font-sans text-2xl font-bold text-amber-700">
              {metricas.pendentes}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setFiltroStatus('ALOCADO');
              setApenasComComprovantes(false);
            }}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroStatus === 'ALOCADO' && !apenasComComprovantes
                ? 'border-emerald-600 ring-1 ring-emerald-600/25'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Alocados</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 font-sans text-2xl font-bold text-emerald-700">
              {metricas.alocados}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setApenasComComprovantes((prev) => !prev);
              if (!apenasComComprovantes) {
                setFiltroStatus('TODOS');
              }
            }}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              apenasComComprovantes
                ? 'border-gold-600 ring-1 ring-gold-500/35 bg-gold-50/40'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-gold-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Com Comprovantes</span>
              <FileCheck2 className="w-4 h-4 text-gold-700" />
            </div>
            <div className="mt-1.5 font-sans text-2xl font-bold text-carmel-950">
              {metricas.comComprovantes}
            </div>
          </button>
        </div>

        <div className="bg-white border border-carmel-200 p-4 rounded-xl shadow-card space-y-3">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-carmel-400 pointer-events-none" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome do catequizando, pais, e-mail ou WhatsApp..."
                className="w-full pl-10 pr-4 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filtroSacramento}
                onChange={(e) => setFiltroSacramento(e.target.value as FiltroSacramentoKey)}
                aria-label="Filtrar por sacramento"
                className="bg-carmel-50/70 border border-carmel-200 rounded-lg px-3 py-2 text-xs font-semibold text-carmel-800 focus:bg-white focus:border-gold-500"
              >
                <option value="TODOS">Todos os sacramentos</option>
                <option value="BATIZADO">Batizado</option>
                <option value="NAO_BATIZADO">Não batizado</option>
                <option value="COM_COMUNHAO">Com 1ª Comunhão</option>
                <option value="SEM_COMUNHAO">Sem 1ª Comunhão</option>
              </select>

              <button
                type="button"
                onClick={() => setOrdemChegada((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-carmel-50 hover:bg-carmel-100 text-carmel-800 border border-carmel-200 text-xs font-semibold transition-colors"
                title="Alterar ordenação por data de chegada"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-gold-700" />
                <span>
                  {ordemChegada === 'asc' ? 'Mais antigos primeiro' : 'Mais recentes primeiro'}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-carmel-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'PENDENTE', label: 'Pendentes' },
                  { key: 'TODOS', label: 'Todos' },
                  { key: 'ALOCADO', label: 'Alocados' },
                  { key: 'REJEITADO', label: 'Recusados' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFiltroStatus(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                    filtroStatus === opt.key
                      ? 'bg-carmel-800 text-carmel-50 border-carmel-800'
                      : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              {apenasComComprovantes && (
                <button
                  type="button"
                  onClick={() => setApenasComComprovantes(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gold-100 text-gold-800 border border-gold-300"
                >
                  <Paperclip className="w-3 h-3" />
                  <span>Somente com comprovante</span>
                  <X className="w-3 h-3 ml-0.5" />
                </button>
              )}
            </div>

            <span className="text-xs text-carmel-600 tabular-nums">
              Exibindo <strong>{solicitacoesFiltradas.length}</strong> de {solicitacoes.length}{' '}
              inscrições
            </span>
          </div>
        </div>

        {error && <ApiErrorAlert error={error} onRetry={carregarDados} />}

        {isLoading && solicitacoes.length === 0 ? (
          <div className="bg-white border border-carmel-200 rounded-2xl p-6 space-y-3 shadow-card animate-pulse">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-14 bg-carmel-100 rounded-xl" />
            ))}
          </div>
        ) : !error && solicitacoesFiltradas.length === 0 ? (
          <div className="bg-white border border-carmel-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-card space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-carmel-100 text-gold-700 flex items-center justify-center mx-auto">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-carmel-950">Nenhuma inscrição encontrada</h3>
            <p className="text-sm text-carmel-600">
              {busca ||
              filtroStatus !== 'TODOS' ||
              filtroSacramento !== 'TODOS' ||
              apenasComComprovantes
                ? 'Nenhuma pré-matrícula corresponde aos filtros ativos. Experimente alternar para "Todos" ou limpar a busca.'
                : 'As pré-matrículas enviadas pelo formulário do Tally aparecerão automaticamente aqui.'}
            </p>
            {(busca ||
              filtroStatus !== 'TODOS' ||
              filtroSacramento !== 'TODOS' ||
              apenasComComprovantes) && (
              <button
                type="button"
                onClick={() => {
                  setBusca('');
                  setFiltroStatus('TODOS');
                  setFiltroSacramento('TODOS');
                  setApenasComComprovantes(false);
                }}
                className="px-4 py-2 rounded-lg bg-carmel-100 hover:bg-carmel-200/80 text-carmel-900 text-xs font-semibold transition-colors"
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden md:block bg-white border border-carmel-200 rounded-2xl overflow-hidden shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-carmel-700">
                  <thead className="bg-carmel-50 border-b border-carmel-200 text-[11px] font-semibold uppercase tracking-wider text-carmel-600">
                    <tr>
                      <th className="px-5 py-3.5">Ordem / Envio</th>
                      <th className="px-5 py-3.5">Catequizando(a)</th>
                      <th className="px-5 py-3.5">WhatsApp</th>
                      <th className="px-5 py-3.5">Sacramentos</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Triagem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-carmel-100">
                    {solicitacoesFiltradas.map((item) => {
                      const nome = obterNomeInscrito(item);
                      const idade = calcularIdade(item.dataNascimento);
                      const telefone = obterTelefoneInscrito(item);
                      const waLink = gerarLinkWhatsApp(telefone);
                      const grupo = normalizarStatusGrupo(item.status);
                      const badge = STATUS_STYLE[grupo];
                      const posicao = mapaPosicaoFila.get(item.id) || item.id;

                      return (
                        <tr
                          key={item.id}
                          onClick={() => setInscritoSelecionadoId(item.id)}
                          className="hover:bg-carmel-50/80 transition-colors cursor-pointer group"
                        >
                          <td className="px-5 py-4 whitespace-nowrap tabular-nums">
                            <div className="font-mono font-bold text-carmel-900">#{posicao}</div>
                            <div className="text-[11px] text-carmel-500 mt-0.5">
                              {formatarDataHoraBR(
                                item.dataEnvioTally || item.criadoEm,
                                item.dataSolicitacao
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-carmel-100 border border-carmel-200 flex items-center justify-center text-carmel-800 font-bold text-xs shrink-0">
                                {nome.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-sm text-carmel-950 group-hover:text-carmel-800 truncate max-w-[260px]">
                                  {nome}
                                </div>
                                <div className="text-[11px] text-carmel-500 flex items-center gap-1.5 mt-0.5 tabular-nums">
                                  {idade !== null && (
                                    <span className="font-semibold text-carmel-700">
                                      {idade} {idade === 1 ? 'ano' : 'anos'}
                                    </span>
                                  )}
                                  {idade !== null && item.email && <span>•</span>}
                                  {item.email && (
                                    <span className="truncate max-w-[180px]">{item.email}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td
                            className="px-5 py-4 whitespace-nowrap tabular-nums"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {telefone ? (
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-carmel-900">{telefone}</span>
                                {waLink && (
                                  <a
                                    href={waLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Abrir conversa no WhatsApp"
                                    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="text-carmel-400">—</span>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {renderBadgeSacramento(
                                'Batismo',
                                item.batizado,
                                item.urlCertidaoBatismo
                              )}
                              {renderBadgeSacramento(
                                '1ª Comunhão',
                                item.primeiraComunhao,
                                item.urlComprovanteComunhao
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setInscritoSelecionadoId(item.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors shadow-sm"
                            >
                              <Eye className="w-3.5 h-3.5 text-gold-300" />
                              <span>Ver ficha</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="md:hidden space-y-3">
              {solicitacoesFiltradas.map((item) => {
                const nome = obterNomeInscrito(item);
                const idade = calcularIdade(item.dataNascimento);
                const telefone = obterTelefoneInscrito(item);
                const waLink = gerarLinkWhatsApp(telefone);
                const grupo = normalizarStatusGrupo(item.status);
                const badge = STATUS_STYLE[grupo];
                const posicao = mapaPosicaoFila.get(item.id) || item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => setInscritoSelecionadoId(item.id)}
                    className="bg-white border border-carmel-200 rounded-xl p-4 shadow-card space-y-3 active:bg-carmel-50"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-carmel-500 tabular-nums">
                          <span className="font-mono font-bold text-carmel-800">#{posicao}</span>
                          <span>
                            {formatarDataHoraBR(
                              item.dataEnvioTally || item.criadoEm,
                              item.dataSolicitacao
                            )}
                          </span>
                        </div>
                        <h3 className="font-semibold text-base text-carmel-950 mt-0.5 truncate">
                          {nome}
                        </h3>
                        {idade !== null && (
                          <div className="text-xs text-carmel-600 tabular-nums">
                            {idade} {idade === 1 ? 'ano' : 'anos'}
                          </div>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {renderBadgeSacramento('Batismo', item.batizado, item.urlCertidaoBatismo)}
                      {renderBadgeSacramento(
                        '1ª Comunhão',
                        item.primeiraComunhao,
                        item.urlComprovanteComunhao
                      )}
                    </div>

                    <div
                      className="pt-2.5 border-t border-carmel-100 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {waLink && telefone ? (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold tabular-nums"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{telefone}</span>
                        </a>
                      ) : (
                        <span className="text-xs text-carmel-500">Sem WhatsApp</span>
                      )}

                      <button
                        type="button"
                        onClick={() => setInscritoSelecionadoId(item.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-carmel-800 text-carmel-50 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5 text-gold-300" />
                        <span>Ver ficha</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <InscritoDrawer
        inscrito={inscritoSelecionado}
        posicaoFila={
          inscritoSelecionado ? mapaPosicaoFila.get(inscritoSelecionado.id) || null : null
        }
        turmas={turmas}
        onClose={() => setInscritoSelecionadoId(null)}
        onSalvarObservacoes={handleSalvarObservacoes}
        onAprovarEAlocar={handleAprovarEAlocar}
        onRejeitar={handleRejeitar}
        onReabrir={handleReabrir}
      />

      <NovaSolicitacaoModal
        isOpen={isNovaModalOpen}
        onClose={() => setIsNovaModalOpen(false)}
        onSuccess={() => {
          carregarDados();
          exibirToast('success', 'Pré-matrícula registrada na fila de espera.');
        }}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[90] max-w-sm px-4 py-3 rounded-xl shadow-modal border text-sm font-semibold flex items-center gap-2.5 animate-fadeIn ${
            toast.tipo === 'success'
              ? 'bg-carmel-900 text-carmel-50 border-gold-400/50'
              : 'bg-red-800 text-white border-red-400/40'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-gold-300 shrink-0" />
          <span>{toast.mensagem}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 p-1 rounded text-carmel-300 hover:text-white"
            aria-label="Fechar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};
