import React, { useState, useEffect, useCallback } from 'react';
import { Turma, Catequizando, AulaHistorico } from '../types';
import { api } from '../services/api';
import { TurmaAlunosTab } from './TurmaAlunosTab';
import { TurmaHistoricoTab } from './TurmaHistoricoTab';
import { ConfirmModal } from './ui/ConfirmModal';
import { ToastMessage, ToastNotification } from './ui/ToastNotification';
import { FrequenciaDrawer } from '../features/aulas/components/FrequenciaDrawer';
import { ProjetarPinModal } from '../features/aulas/components/ProjetarPinModal';
import { AulaComDetalhes } from '../features/aulas/types/aula';
import {
  ArrowLeft,
  Sparkles,
  Users,
  BookOpen,
  Radio,
  Clock,
  Play,
  Square,
  Copy,
  Check,
  CheckCircle2,
  XCircle,
  MapPin,
  UserCheck,
  Maximize2,
  Loader2,
} from 'lucide-react';

interface TurmaPaginaViewProps {
  turma: Turma;
  onVoltar: () => void;
  onTurmaUpdate: (turma: Turma) => void;
}

export const TurmaPaginaView: React.FC<TurmaPaginaViewProps> = ({
  turma,
  onVoltar,
  onTurmaUpdate,
}) => {
  const [secaoAtiva, setSecaoAtiva] = useState<'AULA_DIA' | 'ALUNOS' | 'HISTORICO'>('AULA_DIA');

  const [alunos, setAlunos] = useState<Catequizando[]>([]);
  const [loadingAlunos, setLoadingAlunos] = useState(true);
  const [copiedPin, setCopiedPin] = useState(false);
  const [descricaoAula, setDescricaoAula] = useState('');
  const [minutosValidade, setMinutosValidade] = useState(120);
  const [tempoRestante, setTempoRestante] = useState<string>('');
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmandoEncerrar, setConfirmandoEncerrar] = useState(false);
  const [projetandoPin, setProjetandoPin] = useState(false);
  const [aulaDrawer, setAulaDrawer] = useState<AulaComDetalhes | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const exibirToast = useCallback((tipo: 'success' | 'error', mensagem: string) => {
    setToast({ tipo, mensagem });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const carregarAlunos = useCallback(async () => {
    setLoadingAlunos(true);
    try {
      const data = await api.getAlunosTurma(turma.id);
      setAlunos(data);
    } finally {
      setLoadingAlunos(false);
    }
  }, [turma.id]);

  const recarregarTurmaEAlunos = useCallback(async () => {
    const turmasAtualizadas = await api.getTurmas();
    const atualizada = turmasAtualizadas.find((t) => t.id === turma.id);
    if (atualizada) {
      onTurmaUpdate(atualizada);
    }
    await carregarAlunos();
  }, [turma.id, onTurmaUpdate, carregarAlunos]);

  useEffect(() => {
    carregarAlunos();
  }, [carregarAlunos]);

  const horarioExpiracaoAtiva = turma.aulaAtiva?.horarioExpiracao;

  useEffect(() => {
    if (!horarioExpiracaoAtiva) return;

    const atualizarRelogio = () => {
      const expira = new Date(horarioExpiracaoAtiva).getTime();
      const diff = expira - Date.now();

      if (diff <= 0) {
        setTempoRestante('PIN Expirado');
      } else {
        const hrs = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);
        if (hrs > 0) {
          setTempoRestante(`${hrs}h ${mins}m ${secs < 10 ? '0' : ''}${secs}s restantes`);
        } else {
          setTempoRestante(`${mins}m ${secs < 10 ? '0' : ''}${secs}s restantes`);
        }
      }
    };

    atualizarRelogio();
    const interval = setInterval(atualizarRelogio, 1000);
    return () => clearInterval(interval);
  }, [horarioExpiracaoAtiva]);

  const handleIniciarAula = async () => {
    setActionLoading(true);
    try {
      const updated = await api.iniciarAula(
        turma.id,
        descricaoAula.trim() || 'Encontro Catequético',
        minutosValidade
      );
      onTurmaUpdate(updated);
      setDescricaoAula('');
      await carregarAlunos();
      exibirToast('success', 'Encontro iniciado e PIN temporário gerado com sucesso.');
    } catch {
      exibirToast('error', 'Não foi possível iniciar o encontro. Tente novamente.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmarEncerramento = async () => {
    setActionLoading(true);
    try {
      const updated = await api.encerrarAula(turma.id, turma.aulaAtiva?.id);
      onTurmaUpdate(updated);
      setConfirmandoEncerrar(false);
      setProjetandoPin(false);
      await carregarAlunos();
      exibirToast(
        'success',
        'Encontro encerrado. O PIN temporário foi invalidado permanentemente.'
      );
    } catch {
      exibirToast('error', 'Não foi possível encerrar a chamada. Tente novamente.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyPin = () => {
    if (!turma.aulaAtiva?.pin) return;
    navigator.clipboard.writeText(turma.aulaAtiva.pin);
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2000);
    exibirToast('success', 'PIN copiado para a área de transferência.');
  };

  const handleTogglePresenca = async (aluno: Catequizando) => {
    const novoStatus = !aluno.presencaNaAula;
    const aulaIdAlvo =
      turma.aulaAtiva?.id ||
      (turma.aulasHistorico && turma.aulasHistorico.length > 0 ? turma.aulasHistorico[0].id : null);

    setAlunos((prev) =>
      prev.map((a) => {
        if (a.matricula === aluno.matricula) {
          const deltaPresenca = novoStatus ? 1 : -1;
          const deltaFalta = novoStatus ? -1 : 1;
          return {
            ...a,
            presencaNaAula: novoStatus,
            origemPresenca: novoStatus ? 'MANUAL' : 'NENHUMA',
            totalPresencas: Math.max(0, (a.totalPresencas || 0) + deltaPresenca),
            totalFaltas: Math.max(0, (a.totalFaltas || 0) + deltaFalta),
          };
        }
        return a;
      })
    );

    if (aulaIdAlvo) {
      try {
        await api.togglePresenca(aulaIdAlvo, aluno.matricula, novoStatus);
        const turmasAtualizadas = await api.getTurmas();
        const turmaAtualizada = turmasAtualizadas.find((t) => t.id === turma.id);
        if (turmaAtualizada) {
          onTurmaUpdate(turmaAtualizada);
        }
        exibirToast(
          'success',
          novoStatus
            ? `Presença confirmada para ${aluno.nome}.`
            : `Falta registrada para ${aluno.nome}.`
        );
      } catch {
        await carregarAlunos();
        exibirToast('error', `Não foi possível atualizar a chamada de ${aluno.nome}.`);
      }
    }
  };

  const abrirFrequenciaHistorico = (aulaHist: AulaHistorico) => {
    setAulaDrawer({
      id: aulaHist.id,
      idTurma: turma.id,
      turmaNome: turma.nomeTurma,
      nomeTurma: turma.nomeTurma,
      anoLetivoTurma: turma.anoLetivo,
      data: aulaHist.dataIso || aulaHist.data,
      pin: null,
      horarioExpiracao: null,
      status: 'ENCERRADA',
      isAtiva: false,
      descricaoConteudo: aulaHist.tema,
      totalMatriculados: aulaHist.totalMatriculados,
      totalPresentes: aulaHist.totalPresentes,
      totalAusentes: aulaHist.totalFaltas,
      taxaPresenca: aulaHist.taxaPresenca,
      nomesAusentesResumo: aulaHist.alunosFaltantes.slice(0, 3).map((a) => a.nome),
    });
  };

  const totalPresentes = alunos.filter((a) => a.presencaNaAula).length;
  const totalAusentesAtuais = Math.max(0, alunos.length - totalPresentes);
  const percentualPresenca =
    alunos.length > 0 ? Math.round((totalPresentes / alunos.length) * 100) : 0;
  const totalAulasHistorico = turma.aulasHistorico?.length || 0;

  const aulaAtivaParaProjecao: AulaComDetalhes | null = turma.aulaAtiva
    ? {
        id: turma.aulaAtiva.id,
        idTurma: turma.id,
        turmaNome: turma.nomeTurma,
        nomeTurma: turma.nomeTurma,
        anoLetivoTurma: turma.anoLetivo,
        data: new Date().toISOString().split('T')[0],
        pin: turma.aulaAtiva.pin,
        horarioExpiracao: turma.aulaAtiva.horarioExpiracao,
        status: 'AO_VIVO',
        isAtiva: true,
        descricaoConteudo: turma.aulaAtiva.descricao || null,
        totalMatriculados: alunos.length,
        totalPresentes,
        totalAusentes: totalAusentesAtuais,
        taxaPresenca: percentualPresenca,
        nomesAusentesResumo: [],
      }
    : null;

  return (
    <>
      <div className="space-y-6 animate-fadeIn pb-12">
        <div className="bg-white border border-carmel-200 rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onVoltar}
                className="inline-flex items-center gap-2 text-xs font-semibold text-carmel-700 hover:text-carmel-950 transition-colors bg-carmel-50 hover:bg-carmel-100 px-3 py-1.5 rounded-lg border border-carmel-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar para Turmas</span>
              </button>

              <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-md bg-gold-100 text-gold-800 border border-gold-300">
                  {turma.sacramento}
                </span>
                <span className="text-xs font-medium text-carmel-600 tabular-nums">
                  Ano Letivo {turma.anoLetivo}
                </span>
                {turma.aulaAtiva && (
                  <span className="px-2.5 py-0.5 text-xs font-bold rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5 tabular-nums">
                    <Radio className="w-3 h-3 text-emerald-700 animate-pulse" />
                    Aula Ao Vivo: PIN {turma.aulaAtiva.pin}
                  </span>
                )}
              </div>

              <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight">
                {turma.nomeTurma}
              </h1>

              <div className="flex items-center gap-4 text-xs text-carmel-600 pt-0.5 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gold-600" />
                  {turma.horario}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gold-600" />
                  {turma.sala}
                </span>
                <span className="flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-gold-600" />
                  Catequista:{' '}
                  <strong className="text-carmel-900 font-semibold">{turma.catequistaNome}</strong>
                </span>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-xl bg-carmel-50 border border-carmel-200 text-left sm:text-right shrink-0">
              <div className="text-[11px] text-carmel-600 uppercase font-semibold tracking-wide">
                Catequizandos
              </div>
              <div className="font-sans font-bold text-lg text-carmel-950 tabular-nums">
                {alunos.length} {alunos.length === 1 ? 'matriculado' : 'matriculados'}
              </div>
            </div>
          </div>

          <div
            className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-carmel-200"
            role="tablist"
            aria-label="Seções da turma"
          >
            <button
              type="button"
              role="tab"
              aria-selected={secaoAtiva === 'AULA_DIA'}
              onClick={() => setSecaoAtiva('AULA_DIA')}
              className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors flex items-center gap-2 ${
                secaoAtiva === 'AULA_DIA'
                  ? 'bg-carmel-800 text-carmel-50 border-carmel-800 shadow-sm'
                  : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
              }`}
            >
              <Sparkles
                className={`w-4 h-4 ${secaoAtiva === 'AULA_DIA' ? 'text-gold-300' : 'text-gold-700'}`}
              />
              <span>Aula do Dia & PIN</span>
              {turma.aulaAtiva && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={secaoAtiva === 'ALUNOS'}
              onClick={() => setSecaoAtiva('ALUNOS')}
              className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors flex items-center gap-2 ${
                secaoAtiva === 'ALUNOS'
                  ? 'bg-carmel-800 text-carmel-50 border-carmel-800 shadow-sm'
                  : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
              }`}
            >
              <Users
                className={`w-4 h-4 ${secaoAtiva === 'ALUNOS' ? 'text-gold-300' : 'text-gold-700'}`}
              />
              <span>Catequizandos</span>
              <span
                className={`text-xs font-mono px-2 py-0.5 rounded-full tabular-nums ${
                  secaoAtiva === 'ALUNOS'
                    ? 'bg-carmel-950/50 text-gold-200'
                    : 'bg-white text-carmel-700 border border-carmel-200'
                }`}
              >
                {alunos.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={secaoAtiva === 'HISTORICO'}
              onClick={() => setSecaoAtiva('HISTORICO')}
              className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors flex items-center gap-2 ${
                secaoAtiva === 'HISTORICO'
                  ? 'bg-carmel-800 text-carmel-50 border-carmel-800 shadow-sm'
                  : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
              }`}
            >
              <BookOpen
                className={`w-4 h-4 ${secaoAtiva === 'HISTORICO' ? 'text-gold-300' : 'text-gold-700'}`}
              />
              <span>Histórico de Encontros</span>
              <span
                className={`text-xs font-mono px-2 py-0.5 rounded-full tabular-nums ${
                  secaoAtiva === 'HISTORICO'
                    ? 'bg-carmel-950/50 text-gold-200'
                    : 'bg-white text-carmel-700 border border-carmel-200'
                }`}
              >
                {totalAulasHistorico}
              </span>
            </button>
          </div>
        </div>

        {secaoAtiva === 'AULA_DIA' && (
          <div className="space-y-6 animate-fadeIn">
            {turma.aulaAtiva ? (
              <div className="bg-carmel-900 border border-gold-500/40 rounded-2xl p-6 sm:p-8 shadow-card text-carmel-50">
                <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                    </span>
                    <span className="font-semibold text-xs uppercase tracking-wider text-emerald-300">
                      Sessão de Chamada Aberta
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-gold-200 font-mono bg-carmel-950/60 px-3 py-1.5 rounded-lg border border-gold-500/30 flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-4 h-4 text-gold-300" />
                      {tempoRestante}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmandoEncerrar(true)}
                      disabled={actionLoading}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-100 hover:text-white bg-red-900/75 hover:bg-red-800 border border-red-400/35 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>Encerrar Encontro</span>
                    </button>
                  </div>
                </div>

                <div className="text-center py-7 bg-carmel-950/70 border border-gold-400/35 rounded-2xl my-4">
                  <div className="text-xs font-semibold text-gold-300 uppercase tracking-widest mb-2">
                    Código PIN Temporário da Chamada
                  </div>
                  <div className="font-mono text-5xl sm:text-7xl font-bold tracking-[0.22em] text-gold-200 select-all tabular-nums">
                    {turma.aulaAtiva.pin}
                  </div>
                  <div className="mt-5 flex items-center justify-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCopyPin}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-carmel-800 hover:bg-carmel-700 text-carmel-50 border border-gold-400/40 rounded-lg transition-colors"
                    >
                      {copiedPin ? (
                        <Check className="w-4 h-4 text-emerald-300" />
                      ) : (
                        <Copy className="w-4 h-4 text-gold-300" />
                      )}
                      <span>{copiedPin ? 'PIN Copiado!' : 'Copiar PIN'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setProjetandoPin(true)}
                      className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-gold-600 hover:bg-gold-500 text-carmel-950 rounded-lg transition-colors shadow-sm"
                    >
                      <Maximize2 className="w-4 h-4" />
                      <span>Projetar em Tela Cheia</span>
                    </button>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gold-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-carmel-200">
                  <span className="font-medium text-carmel-50">
                    Tema: {turma.aulaAtiva.descricao || 'Encontro em andamento'}
                  </span>
                  <span className="font-semibold text-gold-200 tabular-nums">
                    {totalPresentes} de {alunos.length} catequizandos presentes (
                    {percentualPresenca}%)
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-carmel-200 rounded-2xl p-6 sm:p-7 shadow-card">
                <div className="flex items-center gap-2.5 mb-2">
                  <Sparkles className="w-5 h-5 text-gold-600" />
                  <h2 className="font-heading text-xl text-carmel-950">
                    Iniciar Encontro de Hoje & Habilitar Chamada
                  </h2>
                </div>
                <p className="text-sm text-carmel-600 mb-6 max-w-2xl">
                  Ao iniciar o encontro, o sistema gera um PIN temporário exclusivo para registro de
                  presença pelo Portal do Aluno. O código é apagado assim que o encontro for
                  encerrado.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                      Tema ou Conteúdo Ministrado no Encontro
                    </label>
                    <input
                      type="text"
                      value={descricaoAula}
                      onChange={(e) => setDescricaoAula(e.target.value)}
                      placeholder="Ex: Oração do Pai Nosso e os Dez Mandamentos"
                      className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                      Validade Máxima do PIN
                    </label>
                    <select
                      value={minutosValidade}
                      onChange={(e) => setMinutosValidade(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
                    >
                      <option value={60}>1 hora</option>
                      <option value={90}>1 hora e 30 min</option>
                      <option value={120}>2 horas</option>
                      <option value={240}>4 horas</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleIniciarAula}
                  disabled={actionLoading}
                  className="px-5 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-sm shadow-sm inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  {actionLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gerando PIN...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Iniciar Encontro & Gerar PIN</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="bg-white border border-carmel-200 rounded-2xl p-5 sm:p-6 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-heading text-lg text-carmel-950 flex items-center gap-2">
                    <Users className="w-4 h-4 text-gold-700" />
                    {turma.aulaAtiva
                      ? 'Presenças no Encontro Ao Vivo'
                      : 'Lista de Presença do Último Encontro'}
                  </h2>
                  <p className="text-xs text-carmel-600 mt-0.5 tabular-nums">
                    {totalPresentes} {totalPresentes === 1 ? 'presente' : 'presentes'} •{' '}
                    {totalAusentesAtuais} {totalAusentesAtuais === 1 ? 'ausente' : 'ausentes'}
                  </p>
                </div>

                <div className="text-xs text-carmel-600 bg-carmel-50 px-3 py-1.5 rounded-lg border border-carmel-200">
                  Clique no botão ao lado de cada aluno para ajustar a chamada
                </div>
              </div>

              {loadingAlunos ? (
                <div className="space-y-2.5 animate-pulse">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-14 rounded-xl bg-carmel-100/80 border border-carmel-200/60"
                    />
                  ))}
                </div>
              ) : alunos.length === 0 ? (
                <div className="text-center py-12 bg-carmel-50 border border-carmel-200 rounded-xl text-carmel-600 text-sm">
                  Nenhum catequizando matriculado nesta turma até o momento.
                </div>
              ) : (
                <div className="border border-carmel-200 rounded-xl overflow-hidden divide-y divide-carmel-100">
                  {alunos.map((aluno) => {
                    const isPresente = aluno.presencaNaAula;
                    return (
                      <div
                        key={aluno.matricula}
                        className="p-3.5 sm:px-4 flex items-center justify-between gap-3 bg-white hover:bg-carmel-50/70 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-carmel-950 truncate">
                              {aluno.nome}
                            </span>
                            {isPresente && (
                              <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                                {aluno.origemPresenca === 'PIN' ? 'Via PIN' : 'Manual'}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-carmel-600 mt-0.5 tabular-nums">
                            Matrícula #{aluno.matricula}
                            {aluno.cpf ? ` • CPF ${aluno.cpf}` : ''} • Faltas no ano:{' '}
                            <strong
                              className={
                                aluno.totalFaltas >= 5
                                  ? 'text-red-700'
                                  : aluno.totalFaltas >= 3
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }
                            >
                              {aluno.totalFaltas}
                            </strong>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleTogglePresenca(aluno)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                            isPresente
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                              : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                          }`}
                        >
                          {isPresente ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Presente</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-carmel-500" />
                              <span>Falta</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {secaoAtiva === 'ALUNOS' && (
          <div className="bg-white border border-carmel-200 rounded-2xl p-5 sm:p-6 shadow-card">
            <TurmaAlunosTab alunos={alunos} turmaNome={turma.nomeTurma} />
          </div>
        )}

        {secaoAtiva === 'HISTORICO' && (
          <div className="bg-white border border-carmel-200 rounded-2xl p-5 sm:p-6 shadow-card">
            <TurmaHistoricoTab
              aulas={turma.aulasHistorico || []}
              turmaNome={turma.nomeTurma}
              onAbrirFrequencia={abrirFrequenciaHistorico}
            />
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmandoEncerrar}
        title="Encerrar Encontro?"
        subtitle={turma.nomeTurma}
        description={
          <>
            <p>
              Ao confirmar o encerramento, o código PIN temporário será{' '}
              <strong className="text-carmel-950">invalidado permanentemente</strong> e não poderá
              mais ser usado no Portal do Aluno.
            </p>
            <div className="p-3 rounded-xl bg-carmel-50 border border-carmel-200 text-xs text-carmel-800 tabular-nums">
              <strong>
                {totalPresentes} de {alunos.length} presentes
              </strong>{' '}
              — os {totalAusentesAtuais}{' '}
              {totalAusentesAtuais === 1
                ? 'catequizando sem registro constará como falta.'
                : 'catequizandos sem registro constarão como falta.'}
            </div>
          </>
        }
        confirmLabel="Encerrar Encontro"
        cancelLabel="Manter Aberto"
        variant="warning"
        isProcessing={actionLoading}
        onClose={() => setConfirmandoEncerrar(false)}
        onConfirm={handleConfirmarEncerramento}
      />

      <ProjetarPinModal
        isOpen={projetandoPin}
        onClose={() => setProjetandoPin(false)}
        aula={aulaAtivaParaProjecao}
        onSolicitarEncerrar={() => {
          setProjetandoPin(false);
          setConfirmandoEncerrar(true);
        }}
      />

      <FrequenciaDrawer
        aula={aulaDrawer}
        onClose={() => setAulaDrawer(null)}
        onAtualizado={(atualizada) => {
          setAulaDrawer(atualizada);
          recarregarTurmaEAlunos();
        }}
        onSolicitarEncerrar={() => setConfirmandoEncerrar(true)}
        onSolicitarProjetar={() => setProjetandoPin(true)}
        onToast={exibirToast}
      />

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </>
  );
};
