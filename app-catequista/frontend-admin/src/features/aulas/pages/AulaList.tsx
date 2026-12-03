import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { aulaService } from '../services/aulaService';
import { turmaService } from '../../turmas/services/turmaService';
import { AulaComDetalhes, DadosDetalhamentoAula } from '../types/aula';
import { DadosDetalhamentoTurma } from '../../turmas/types/turma';
import { NovaAulaModal } from '../components/NovaAulaModal';
import { ProjetarPinModal } from '../components/ProjetarPinModal';
import { EditarAulaModal } from '../components/EditarAulaModal';
import { FrequenciaDrawer } from '../components/FrequenciaDrawer';
import { EncerrarEncontroModal } from '../components/EncerrarEncontroModal';
import { ExcluirEncontroModal } from '../components/ExcluirEncontroModal';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import {
  formatarDataBR,
  formatarTempoRestante,
  isAulaAoVivo,
} from '../utils/aulaHelpers';
import {
  Sparkles,
  Search,
  Calendar,
  Trash2,
  Radio,
  Copy,
  Check,
  Maximize2,
  Edit2,
  Plus,
  GraduationCap,
  RefreshCw,
  Square,
  Users,
  UserX,
  TrendingUp,
  ClipboardCheck,
  Clock,
  CheckCircle2,
  X,
  ChevronRight,
} from 'lucide-react';

type StatusFiltro = 'TODOS' | 'AO_VIVO' | 'ENCERRADAS' | 'COM_FALTAS';

interface ToastState {
  tipo: 'success' | 'error';
  mensagem: string;
}

function enriquecerAula(
  aula: DadosDetalhamentoAula,
  turmas: DadosDetalhamentoTurma[]
): AulaComDetalhes {
  const turma = turmas.find((t) => t.id === aula.idTurma);
  const ativa = isAulaAoVivo(aula);
  const totalMatriculados = aula.totalMatriculados ?? 0;
  const totalPresentes = aula.totalPresentes ?? 0;
  const totalAusentes = aula.totalAusentes ?? Math.max(0, totalMatriculados - totalPresentes);
  const taxaPresenca =
    aula.taxaPresenca !== undefined
      ? aula.taxaPresenca
      : totalMatriculados > 0
      ? Math.round((totalPresentes / totalMatriculados) * 1000) / 10
      : 0;

  return {
    ...aula,
    pin: ativa ? aula.pin : null,
    status: ativa ? 'AO_VIVO' : 'ENCERRADA',
    nomeTurma: aula.turmaNome || turma?.nomeTurma || `Turma #${aula.idTurma}`,
    anoLetivoTurma: aula.anoLetivoTurma ?? turma?.anoLetivo ?? null,
    isAtiva: ativa,
    totalMatriculados,
    totalPresentes,
    totalAusentes,
    taxaPresenca,
    nomesAusentesResumo: aula.nomesAusentesResumo ?? [],
  };
}

function formatarPreviaAusentes(nomes: string[], totalAusentes: number): string {
  if (totalAusentes <= 0 || nomes.length === 0) return '';
  const restantes = totalAusentes - nomes.length;
  const base = nomes.join(', ');
  return restantes > 0 ? `${base} +${restantes}` : base;
}

export const AulaList: React.FC = () => {
  const [aulas, setAulas] = useState<AulaComDetalhes[]>([]);
  const [turmas, setTurmas] = useState<DadosDetalhamentoTurma[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [turmaFiltro, setTurmaFiltro] = useState<string>('TODAS');
  const [statusFiltro, setStatusFiltro] = useState<StatusFiltro>('TODOS');
  const [, setTickRelogio] = useState(0);

  const [isNovaModalOpen, setIsNovaModalOpen] = useState(false);
  const [aulaProjetando, setAulaProjetando] = useState<AulaComDetalhes | null>(null);
  const [aulaEmEdicao, setAulaEmEdicao] = useState<AulaComDetalhes | null>(null);
  const [aulaDrawerId, setAulaDrawerId] = useState<number | null>(null);
  const [aulaParaEncerrar, setAulaParaEncerrar] = useState<AulaComDetalhes | null>(null);
  const [aulaParaExcluir, setAulaParaExcluir] = useState<AulaComDetalhes | null>(null);

  const [encerrando, setEncerrando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [copiedPinId, setCopiedPinId] = useState<number | null>(null);
  const [erro, setErro] = useState<any>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const exibirToast = useCallback((tipo: 'success' | 'error', mensagem: string) => {
    setToast({ tipo, mensagem });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const carregarDados = useCallback(async () => {
    setIsLoading(true);
    setErro(null);
    try {
      const [aulasData, turmasData] = await Promise.all([
        aulaService.listar(),
        turmaService.listar().catch(() => []),
      ]);

      setTurmas(turmasData);

      const enriquecidas = aulasData
        .map((aula) => enriquecerAula(aula, turmasData))
        .sort((a, b) => {
          const diffData = new Date(b.data).getTime() - new Date(a.data).getTime();
          return diffData !== 0 ? diffData : b.id - a.id;
        });

      setAulas(enriquecidas);
    } catch (err: any) {
      setErro(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const temAoVivo = useMemo(() => aulas.some((a) => a.isAtiva), [aulas]);

  useEffect(() => {
    if (!temAoVivo) return;
    const interval = setInterval(() => {
      setTickRelogio((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [temAoVivo]);

  const aulaDrawer = useMemo(
    () => (aulaDrawerId !== null ? aulas.find((a) => a.id === aulaDrawerId) || null : null),
    [aulas, aulaDrawerId]
  );

  const handleCopyPin = (pin: string | null, id: number) => {
    if (!pin) return;
    navigator.clipboard.writeText(pin);
    setCopiedPinId(id);
    setTimeout(() => setCopiedPinId(null), 2000);
    exibirToast('success', 'Código PIN copiado para a área de transferência.');
  };

  const handleNovaAulaCriada = (nova: DadosDetalhamentoAula) => {
    const detalhada = enriquecerAula(nova, turmas);
    setAulas((prev) => [detalhada, ...prev.filter((a) => a.id !== detalhada.id)]);
    setAulaProjetando(detalhada);
    exibirToast('success', 'Encontro iniciado e PIN temporário gerado com sucesso.');
  };

  const handleAulaAtualizada = useCallback((atualizada: AulaComDetalhes) => {
    setAulas((prev) => prev.map((item) => (item.id === atualizada.id ? atualizada : item)));
    setAulaProjetando((prev) => (prev && prev.id === atualizada.id ? atualizada : prev));
  }, []);

  const handleConfirmarEncerramento = async (aula: AulaComDetalhes) => {
    setEncerrando(true);
    setErro(null);
    try {
      const atualizadaApi = await aulaService.encerrar(aula.id);
      const enriquecida = enriquecerAula(atualizadaApi, turmas);
      setAulas((prev) => prev.map((a) => (a.id === aula.id ? enriquecida : a)));
      if (aulaProjetando?.id === aula.id) {
        setAulaProjetando(null);
      }
      setAulaParaEncerrar(null);
      exibirToast(
        'success',
        'Encontro encerrado. O PIN temporário foi invalidado permanentemente.'
      );
    } catch (err: any) {
      setErro(err);
      exibirToast('error', 'Não foi possível encerrar o encontro. Tente novamente.');
    } finally {
      setEncerrando(false);
    }
  };

  const handleConfirmarExclusao = async (aula: AulaComDetalhes) => {
    setExcluindo(true);
    setErro(null);
    try {
      await aulaService.excluir(aula.id);
      setAulas((prev) => prev.filter((a) => a.id !== aula.id));
      if (aulaProjetando?.id === aula.id) setAulaProjetando(null);
      if (aulaEmEdicao?.id === aula.id) setAulaEmEdicao(null);
      if (aulaDrawerId === aula.id) setAulaDrawerId(null);
      setAulaParaExcluir(null);
      exibirToast('success', 'Encontro excluído com sucesso.');
    } catch (err: any) {
      setErro(err);
      exibirToast('error', 'Não foi possível excluir o encontro.');
    } finally {
      setExcluindo(false);
    }
  };

  const aulasPorBuscaETurma = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return aulas.filter((aula) => {
      const matchesBusca =
        !termo ||
        aula.data.includes(termo) ||
        formatarDataBR(aula.data).includes(termo) ||
        (aula.descricaoConteudo && aula.descricaoConteudo.toLowerCase().includes(termo)) ||
        aula.nomeTurma.toLowerCase().includes(termo);

      const matchesTurma = turmaFiltro === 'TODAS' || aula.idTurma.toString() === turmaFiltro;
      return matchesBusca && matchesTurma;
    });
  }, [aulas, busca, turmaFiltro]);

  const aulasFiltradas = useMemo(() => {
    return aulasPorBuscaETurma.filter((aula) => {
      if (statusFiltro === 'AO_VIVO') return aula.isAtiva;
      if (statusFiltro === 'ENCERRADAS') return !aula.isAtiva;
      if (statusFiltro === 'COM_FALTAS') return !aula.isAtiva && aula.totalAusentes > 0;
      return true;
    });
  }, [aulasPorBuscaETurma, statusFiltro]);

  const sessoesAoVivoVisiveis = useMemo(() => {
    if (statusFiltro === 'ENCERRADAS' || statusFiltro === 'COM_FALTAS') {
      return [];
    }
    return aulasPorBuscaETurma.filter((a) => a.isAtiva);
  }, [aulasPorBuscaETurma, statusFiltro]);

  const historicoEncerradas = useMemo(() => {
    if (statusFiltro === 'AO_VIVO') {
      return [];
    }
    return aulasFiltradas.filter((a) => !a.isAtiva);
  }, [aulasFiltradas, statusFiltro]);

  const kpis = useMemo(() => {
    const totalEncontros = aulasPorBuscaETurma.length;
    const aoVivoAgora = aulasPorBuscaETurma.filter((a) => a.isAtiva).length;

    const comMatriculados = aulasFiltradas.filter((a) => a.totalMatriculados > 0);
    const mediaPresenca =
      comMatriculados.length > 0
        ? Math.round(
            comMatriculados.reduce((acc, a) => acc + a.taxaPresenca, 0) / comMatriculados.length
          )
        : 0;

    const totalFaltas = aulasFiltradas
      .filter((a) => !a.isAtiva)
      .reduce((acc, a) => acc + a.totalAusentes, 0);

    return { totalEncontros, aoVivoAgora, mediaPresenca, totalFaltas };
  }, [aulasPorBuscaETurma, aulasFiltradas]);

  return (
    <>
      <div className="space-y-6 animate-fadeIn pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-gold-600 shrink-0" />
              <span>Encontros & Frequência</span>
            </h1>
            <p className="text-sm text-carmel-600 mt-1">
              Chamada ao vivo por PIN temporário, histórico de encontros e acompanhamento de faltas.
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
              <span>Iniciar Encontro & PIN</span>
            </button>
          </div>
        </div>

        {erro && <ApiErrorAlert error={erro} onRetry={carregarDados} />}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
          <button
            type="button"
            onClick={() => setStatusFiltro('TODOS')}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              statusFiltro === 'TODOS'
                ? 'border-carmel-800 ring-1 ring-carmel-800/20'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-carmel-600 text-[11px] font-semibold uppercase tracking-wider">
              <span>Total de Encontros</span>
              <Calendar className="w-4 h-4 text-carmel-400" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {kpis.totalEncontros}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFiltro('AO_VIVO')}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              statusFiltro === 'AO_VIVO'
                ? 'border-emerald-700 ring-1 ring-emerald-500/30 bg-emerald-50/30'
                : kpis.aoVivoAgora > 0
                ? 'border-emerald-300 bg-emerald-50/20 hover:border-emerald-500'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Ao Vivo Agora</span>
              <Radio
                className={`w-4 h-4 ${
                  kpis.aoVivoAgora > 0 ? 'text-emerald-600 animate-pulse' : 'text-carmel-400'
                }`}
              />
            </div>
            <div
              className={`mt-1.5 font-sans font-bold text-2xl ${
                kpis.aoVivoAgora > 0 ? 'text-emerald-700' : 'text-carmel-950'
              }`}
            >
              {kpis.aoVivoAgora}
            </div>
          </button>

          <div className="bg-white border border-carmel-200 rounded-xl p-4 shadow-card">
            <div className="flex items-center justify-between text-gold-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Média de Presença</span>
              <TrendingUp className="w-4 h-4 text-gold-700" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {kpis.mediaPresenca}%
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setStatusFiltro((prev) => (prev === 'COM_FALTAS' ? 'TODOS' : 'COM_FALTAS'))
            }
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              statusFiltro === 'COM_FALTAS'
                ? 'border-amber-700 ring-1 ring-amber-500/35 bg-amber-50/40'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-amber-900 text-[11px] font-semibold uppercase tracking-wider">
              <span>Total de Faltas</span>
              <UserX className="w-4 h-4 text-amber-700" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {kpis.totalFaltas}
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
                placeholder="Buscar por tema do encontro, nome da turma ou data..."
                className="w-full pl-10 pr-4 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
              />
            </div>

            <select
              value={turmaFiltro}
              onChange={(e) => setTurmaFiltro(e.target.value)}
              aria-label="Filtrar por turma"
              className="px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-xs font-semibold text-carmel-800 focus:bg-white focus:border-gold-500"
            >
              <option value="TODAS">Todas as Turmas</option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id.toString()}>
                  {t.nomeTurma}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-carmel-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'TODOS', label: 'Todos' },
                  { key: 'AO_VIVO', label: 'Ao Vivo' },
                  { key: 'ENCERRADAS', label: 'Encerrados' },
                  { key: 'COM_FALTAS', label: 'Com faltas' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusFiltro(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                    statusFiltro === opt.key
                      ? 'bg-carmel-800 text-carmel-50 border-carmel-800'
                      : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <span className="text-xs text-carmel-500 tabular-nums">
              {aulasFiltradas.length}{' '}
              {aulasFiltradas.length === 1 ? 'encontro exibido' : 'encontros exibidos'}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white border border-carmel-200 rounded-2xl p-5 shadow-card animate-pulse flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="h-4 bg-carmel-100 rounded w-1/3" />
                  <div className="h-3.5 bg-carmel-100 rounded w-1/2" />
                </div>
                <div className="h-9 bg-carmel-100 rounded-lg w-44" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {(sessoesAoVivoVisiveis.length > 0 || statusFiltro === 'AO_VIVO') && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
                    </span>
                    <h2 className="font-heading text-xl text-carmel-950">Chamadas Ao Vivo</h2>
                    <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums">
                      {sessoesAoVivoVisiveis.length}
                    </span>
                  </div>
                  <span className="text-xs text-carmel-600">
                    O PIN temporário é removido permanentemente ao encerrar o encontro
                  </span>
                </div>

                {sessoesAoVivoVisiveis.length === 0 ? (
                  <div className="py-12 px-6 text-center bg-white border border-carmel-200 rounded-2xl space-y-3 shadow-card">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                      <Radio className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-carmel-950">
                      Nenhuma chamada ao vivo no momento
                    </h3>
                    <p className="text-sm text-carmel-600 max-w-md mx-auto">
                      Inicie um novo encontro para gerar um PIN temporário e acompanhar as
                      presenças em tempo real.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsNovaModalOpen(true)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-xs transition-colors shadow-sm"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Iniciar Encontro & PIN</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {sessoesAoVivoVisiveis.map((aula) => {
                      const pct = Math.round(aula.taxaPresenca);
                      return (
                        <div
                          key={aula.id}
                          className="bg-white border border-emerald-300 ring-1 ring-emerald-200/60 rounded-2xl p-5 shadow-card flex flex-col justify-between gap-4"
                        >
                          <div className="space-y-3.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <Radio className="w-3.5 h-3.5 text-emerald-700 animate-pulse" />
                                <span>AO VIVO • PIN TEMPORÁRIO</span>
                              </span>

                              <div className="flex items-center gap-2.5 text-xs font-mono text-carmel-600 tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-gold-700" />
                                  {formatarDataBR(aula.data)}
                                </span>
                                {aula.horarioExpiracao && (
                                  <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                                    <Clock className="w-3.5 h-3.5" />
                                    {formatarTempoRestante(aula.horarioExpiracao)}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div>
                              <h3 className="font-sans font-bold text-base text-carmel-950 leading-snug">
                                {aula.nomeTurma}
                              </h3>
                              <p className="text-xs text-carmel-600 mt-0.5 line-clamp-2">
                                {aula.descricaoConteudo || 'Encontro pastoral em andamento'}
                              </p>
                            </div>

                            <div className="p-3.5 bg-carmel-50 border border-gold-300/70 rounded-xl flex items-center justify-between gap-3 flex-wrap">
                              <div>
                                <div className="text-[10px] uppercase font-semibold tracking-wider text-gold-800">
                                  PIN Temporário da Chamada
                                </div>
                                <div className="font-mono font-bold text-2xl sm:text-3xl text-carmel-950 tracking-[0.18em] tabular-nums">
                                  {aula.pin}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleCopyPin(aula.pin, aula.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-carmel-800 bg-white hover:bg-carmel-100 rounded-lg border border-carmel-200 transition-colors"
                                  title="Copiar PIN"
                                >
                                  {copiedPinId === aula.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copiedPinId === aula.id ? 'Copiado' : 'Copiar'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setAulaProjetando(aula)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-carmel-50 bg-carmel-800 hover:bg-carmel-700 rounded-lg transition-colors shadow-sm"
                                  title="Projetar PIN em tela cheia na sala"
                                >
                                  <Maximize2 className="w-3.5 h-3.5 text-gold-300" />
                                  <span>Projetar</span>
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1.5 tabular-nums">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-carmel-800 inline-flex items-center gap-1.5">
                                  <Users className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>
                                    {aula.totalPresentes} / {aula.totalMatriculados} presentes
                                  </span>
                                </span>
                                <span className="font-mono font-semibold text-carmel-700">
                                  {pct}%
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-carmel-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                                  style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-carmel-100 flex items-center justify-between gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setAulaDrawerId(aula.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-carmel-100 text-carmel-800 border border-carmel-200 text-xs font-semibold transition-colors"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5 text-gold-700" />
                              <span>Ver lista</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setAulaEmEdicao(aula)}
                                className="p-2 text-carmel-600 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors"
                                title="Editar tema ou data"
                                aria-label="Editar encontro"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setAulaParaEncerrar(aula)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold transition-colors shadow-sm"
                              >
                                <Square className="w-3.5 h-3.5" />
                                <span>Encerrar Encontro</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {statusFiltro !== 'AO_VIVO' && (
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-xl text-carmel-950">
                      Histórico de Encontros
                    </h2>
                    <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-carmel-100 text-carmel-700 border border-carmel-200 tabular-nums">
                      {historicoEncerradas.length}
                    </span>
                  </div>
                  <span className="text-xs text-carmel-500">
                    Ordenados da data mais recente para a mais antiga
                  </span>
                </div>

                {historicoEncerradas.length === 0 ? (
                  <div className="py-14 px-6 text-center bg-white border border-carmel-200 rounded-2xl space-y-3 shadow-card">
                    <div className="w-12 h-12 rounded-2xl bg-carmel-100 text-gold-700 flex items-center justify-center mx-auto">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-carmel-950">
                      Nenhum encontro encerrado encontrado
                    </h3>
                    <p className="text-sm text-carmel-600 max-w-md mx-auto">
                      {busca || turmaFiltro !== 'TODAS' || statusFiltro !== 'TODOS'
                        ? 'Nenhum encontro no histórico corresponde aos filtros aplicados.'
                        : 'Quando um encontro ao vivo for encerrado, o resumo de presença e faltas aparecerá aqui.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {historicoEncerradas.map((aula) => {
                      const pct = Math.round(aula.taxaPresenca);
                      const teveFaltas = aula.totalAusentes > 0;
                      const previaAusentes = formatarPreviaAusentes(
                        aula.nomesAusentesResumo,
                        aula.totalAusentes
                      );

                      return (
                        <article
                          key={aula.id}
                          className="bg-white border border-carmel-200 hover:border-gold-400 rounded-2xl p-4 sm:p-5 shadow-card hover:shadow-card-hover transition-all"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div
                              className="min-w-0 flex-1 space-y-1.5 cursor-pointer"
                              onClick={() => setAulaDrawerId(aula.id)}
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-carmel-100 text-carmel-800 border border-carmel-200 font-mono text-xs font-semibold tabular-nums">
                                  <Calendar className="w-3.5 h-3.5 text-gold-700" />
                                  <span>{formatarDataBR(aula.data)}</span>
                                </span>

                                <span className="text-xs font-semibold text-gold-700">
                                  {aula.nomeTurma}
                                </span>
                              </div>

                              <h3 className="font-sans font-bold text-base text-carmel-950 leading-snug">
                                {aula.descricaoConteudo || 'Encontro pastoral de catequese'}
                              </h3>

                              {teveFaltas && previaAusentes ? (
                                <p className="text-xs text-carmel-600 flex items-center gap-1.5 flex-wrap">
                                  <UserX className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                  <span>
                                    <strong className="text-carmel-800">Faltaram:</strong>{' '}
                                    {previaAusentes}
                                  </span>
                                </p>
                              ) : aula.totalMatriculados > 0 ? (
                                <p className="text-xs text-emerald-800 flex items-center gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                                  <span>Presença integral da turma neste encontro</span>
                                </p>
                              ) : (
                                <p className="text-xs text-carmel-500">
                                  Nenhum catequizando ativo vinculado a esta turma
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-5 shrink-0">
                              <div className="w-full sm:w-52 space-y-1.5 tabular-nums">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="text-carmel-700 font-medium">
                                    {aula.totalPresentes} / {aula.totalMatriculados} presentes ·{' '}
                                    <strong className="text-carmel-950">{pct}%</strong>
                                  </span>
                                </div>

                                <div className="h-2 rounded-full bg-carmel-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      teveFaltas ? 'bg-emerald-600' : 'bg-emerald-600'
                                    }`}
                                    style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                                  />
                                </div>

                                <div>
                                  {aula.totalMatriculados === 0 ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-carmel-100 text-carmel-600 border border-carmel-200">
                                      Sem matrículas
                                    </span>
                                  ) : teveFaltas ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                                      <UserX className="w-3 h-3 text-amber-700" />
                                      <span>
                                        {aula.totalAusentes}{' '}
                                        {aula.totalAusentes === 1 ? 'falta' : 'faltas'}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                                      <span>100% presente</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-carmel-100">
                                <button
                                  type="button"
                                  onClick={() => setAulaDrawerId(aula.id)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-carmel-50 hover:bg-carmel-800 text-carmel-800 hover:text-carmel-50 border border-carmel-200 hover:border-carmel-800 text-xs font-semibold transition-colors"
                                >
                                  <span>Ver faltas e frequência</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setAulaEmEdicao(aula)}
                                  className="p-2 text-carmel-600 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors"
                                  title="Editar tema ou data"
                                  aria-label="Editar encontro"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setAulaParaExcluir(aula)}
                                  className="p-2 text-carmel-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Excluir encontro"
                                  aria-label="Excluir encontro"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </div>

      <FrequenciaDrawer
        aula={aulaDrawer}
        onClose={() => setAulaDrawerId(null)}
        onAtualizado={handleAulaAtualizada}
        onSolicitarEncerrar={(alvo) => setAulaParaEncerrar(alvo)}
        onSolicitarProjetar={(alvo) => setAulaProjetando(alvo)}
        onToast={exibirToast}
      />

      <NovaAulaModal
        isOpen={isNovaModalOpen}
        onClose={() => setIsNovaModalOpen(false)}
        onSuccess={handleNovaAulaCriada}
        turmas={turmas}
      />

      <ProjetarPinModal
        isOpen={!!aulaProjetando}
        onClose={() => setAulaProjetando(null)}
        aula={aulaProjetando}
        onSolicitarEncerrar={(alvo) => setAulaParaEncerrar(alvo)}
      />

      <EditarAulaModal
        isOpen={!!aulaEmEdicao}
        onClose={() => setAulaEmEdicao(null)}
        onSuccess={() => {
          carregarDados();
          exibirToast('success', 'Informações do encontro atualizadas.');
        }}
        aula={aulaEmEdicao}
      />

      <EncerrarEncontroModal
        isOpen={!!aulaParaEncerrar}
        aula={aulaParaEncerrar}
        isProcessing={encerrando}
        onClose={() => setAulaParaEncerrar(null)}
        onConfirm={handleConfirmarEncerramento}
      />

      <ExcluirEncontroModal
        isOpen={!!aulaParaExcluir}
        aula={aulaParaExcluir}
        isProcessing={excluindo}
        onClose={() => setAulaParaExcluir(null)}
        onConfirm={handleConfirmarExclusao}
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
