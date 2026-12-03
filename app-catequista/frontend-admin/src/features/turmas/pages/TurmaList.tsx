import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../../services/api';
import { turmaService } from '../services/turmaService';
import { Turma } from '../../../types';
import { NovaTurmaModal } from '../components/NovaTurmaModal';
import { TurmaCard } from '../../../components/TurmaCard';
import { TurmaPaginaView } from '../../../components/TurmaPaginaView';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { ToastMessage, ToastNotification } from '../../../components/ui/ToastNotification';
import { Plus, Search, GraduationCap, Layers, RefreshCw, Radio, Users, X } from 'lucide-react';

export const TurmaList: React.FC = () => {
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [turmaSelecionada, setTurmaSelecionada] = useState<Turma | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [anoFiltro, setAnoFiltro] = useState<string>('TODOS');
  const [apenasAoVivo, setApenasAoVivo] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [erro, setErro] = useState<any>(null);
  const [turmaParaExcluir, setTurmaParaExcluir] = useState<Turma | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const exibirToast = useCallback((tipo: 'success' | 'error', mensagem: string) => {
    setToast({ tipo, mensagem });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const carregarTurmas = useCallback(async () => {
    setIsLoading(true);
    setErro(null);
    try {
      const data = await api.getTurmas();
      setTurmas(data);
    } catch (err: any) {
      setErro(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarTurmas();
  }, [carregarTurmas]);

  const handleTurmaUpdate = (turmaAtualizada: Turma) => {
    setTurmas((prev) => prev.map((t) => (t.id === turmaAtualizada.id ? turmaAtualizada : t)));
    setTurmaSelecionada(turmaAtualizada);
  };

  const handleConfirmarExclusao = async () => {
    if (!turmaParaExcluir) return;
    setExcluindoId(turmaParaExcluir.id);
    setErro(null);
    try {
      await turmaService.excluir(turmaParaExcluir.id);
      setTurmas((prev) => prev.filter((t) => t.id !== turmaParaExcluir.id));
      if (turmaSelecionada?.id === turmaParaExcluir.id) {
        setTurmaSelecionada(null);
      }
      exibirToast('success', `Turma "${turmaParaExcluir.nomeTurma}" excluída com sucesso.`);
      setTurmaParaExcluir(null);
    } catch (err: any) {
      setTurmaParaExcluir(null);
      setErro(err);
      exibirToast('error', 'Não foi possível excluir a turma selecionada.');
    } finally {
      setExcluindoId(null);
    }
  };

  const anosDisponiveis = useMemo(() => {
    const anos = Array.from(new Set(turmas.map((t) => t.anoLetivo.toString())));
    return anos.sort((a, b) => Number(b) - Number(a));
  }, [turmas]);

  const metricas = useMemo(() => {
    const totalTurmas = turmas.length;
    const comAulaAoVivo = turmas.filter((t) => Boolean(t.aulaAtiva?.pin)).length;
    const totalMatriculados = turmas.reduce((acc, t) => acc + (t.totalAlunos || 0), 0);
    return { totalTurmas, comAulaAoVivo, totalMatriculados };
  }, [turmas]);

  const turmasFiltradas = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return turmas.filter((t) => {
      const matchesBusca =
        !termo ||
        t.nomeTurma.toLowerCase().includes(termo) ||
        t.anoLetivo.toString().includes(termo) ||
        (t.catequistaNome && t.catequistaNome.toLowerCase().includes(termo)) ||
        (t.sacramento && t.sacramento.toLowerCase().includes(termo));

      const matchesAno = anoFiltro === 'TODOS' || t.anoLetivo.toString() === anoFiltro;
      const matchesAoVivo = !apenasAoVivo || Boolean(t.aulaAtiva?.pin);

      return matchesBusca && matchesAno && matchesAoVivo;
    });
  }, [turmas, busca, anoFiltro, apenasAoVivo]);

  const temFiltrosAtivos = Boolean(busca.trim()) || anoFiltro !== 'TODOS' || apenasAoVivo;

  const limparFiltros = () => {
    setBusca('');
    setAnoFiltro('TODOS');
    setApenasAoVivo(false);
  };

  if (turmaSelecionada) {
    return (
      <TurmaPaginaView
        turma={turmaSelecionada}
        onVoltar={() => setTurmaSelecionada(null)}
        onTurmaUpdate={handleTurmaUpdate}
      />
    );
  }

  return (
    <>
      <div className="space-y-6 animate-fadeIn pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-gold-600 shrink-0" />
              <span>Turmas Pastorais</span>
            </h1>
            <p className="text-sm text-carmel-600 mt-1">
              Selecione uma turma para acompanhar catequizandos, faltas, histórico de encontros e
              chamada por PIN.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={carregarTurmas}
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
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-sm transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Turma</span>
            </button>
          </div>
        </div>

        {erro && <ApiErrorAlert error={erro} onRetry={carregarTurmas} />}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <button
            type="button"
            onClick={() => setApenasAoVivo(false)}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              !apenasAoVivo
                ? 'border-carmel-800 ring-1 ring-carmel-800/20'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-carmel-600 text-[11px] font-semibold uppercase tracking-wider">
              <span>Total de Turmas</span>
              <Layers className="w-4 h-4 text-carmel-400" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {metricas.totalTurmas}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setApenasAoVivo((prev) => !prev)}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              apenasAoVivo
                ? 'border-emerald-700 ring-1 ring-emerald-500/30 bg-emerald-50/30'
                : metricas.comAulaAoVivo > 0
                  ? 'border-emerald-300 bg-emerald-50/20 hover:border-emerald-500'
                  : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Com Chamada Ao Vivo</span>
              <Radio
                className={`w-4 h-4 ${
                  metricas.comAulaAoVivo > 0 ? 'text-emerald-600 animate-pulse' : 'text-carmel-400'
                }`}
              />
            </div>
            <div
              className={`mt-1.5 font-sans font-bold text-2xl ${
                metricas.comAulaAoVivo > 0 ? 'text-emerald-700' : 'text-carmel-950'
              }`}
            >
              {metricas.comAulaAoVivo}
            </div>
          </button>

          <div className="bg-white border border-carmel-200 rounded-xl p-4 shadow-card">
            <div className="flex items-center justify-between text-gold-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Catequizandos Ativos</span>
              <Users className="w-4 h-4 text-gold-700" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {metricas.totalMatriculados}
            </div>
          </div>
        </div>

        <div className="bg-white border border-carmel-200 p-4 rounded-xl shadow-card space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-carmel-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome da turma, sacramento, catequista ou ano..."
              className="w-full pl-10 pr-4 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-carmel-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setAnoFiltro('TODOS')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                  anoFiltro === 'TODOS'
                    ? 'bg-carmel-800 text-carmel-50 border-carmel-800'
                    : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                }`}
              >
                Todos os Anos
              </button>
              {anosDisponiveis.map((ano) => (
                <button
                  key={ano}
                  type="button"
                  onClick={() => setAnoFiltro(ano)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border tabular-nums ${
                    anoFiltro === ano
                      ? 'bg-carmel-800 text-carmel-50 border-carmel-800'
                      : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                  }`}
                >
                  Ano {ano}
                </button>
              ))}

              {temFiltrosAtivos && (
                <button
                  type="button"
                  onClick={limparFiltros}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-carmel-700 hover:text-carmel-950 hover:bg-carmel-100 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>

            <span className="text-xs text-carmel-500 tabular-nums">
              {turmasFiltradas.length}{' '}
              {turmasFiltradas.length === 1 ? 'turma exibida' : 'turmas exibidas'}
            </span>
          </div>
        </div>

        <div>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-carmel-200 rounded-xl overflow-hidden shadow-card animate-pulse"
                >
                  <div className="h-40 bg-carmel-100" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-carmel-100 rounded w-3/4" />
                    <div className="h-3 bg-carmel-100 rounded w-1/3" />
                    <div className="h-3 bg-carmel-100 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : turmasFiltradas.length === 0 ? (
            <div className="py-16 text-center bg-white border border-carmel-200 rounded-2xl p-8 space-y-3 shadow-card">
              <div className="w-12 h-12 rounded-2xl bg-carmel-100 text-gold-700 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-carmel-950">
                {temFiltrosAtivos ? 'Nenhuma turma encontrada' : 'Nenhuma turma cadastrada'}
              </h3>
              <p className="text-sm text-carmel-600 max-w-sm mx-auto">
                {temFiltrosAtivos
                  ? 'Nenhuma turma pastoral corresponde aos filtros aplicados.'
                  : 'Ainda não há turmas cadastradas. Clique em "Nova Turma" para registrar a primeira.'}
              </p>
              <div className="pt-1">
                {temFiltrosAtivos ? (
                  <button
                    type="button"
                    onClick={limparFiltros}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-carmel-100 hover:bg-carmel-200 text-carmel-900 text-xs font-semibold transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Limpar filtros</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nova Turma</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {turmasFiltradas.map((turma) => (
                <TurmaCard
                  key={turma.id}
                  turma={turma}
                  onOpen={(t) => setTurmaSelecionada(t)}
                  onDelete={(t) => setTurmaParaExcluir(t)}
                  isDeleting={excluindoId === turma.id}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <NovaTurmaModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          carregarTurmas();
          exibirToast('success', 'Nova turma pastoral cadastrada com sucesso.');
        }}
      />

      <ConfirmModal
        isOpen={Boolean(turmaParaExcluir)}
        title="Excluir Turma?"
        subtitle={
          turmaParaExcluir
            ? `${turmaParaExcluir.sacramento} • Ano Letivo ${turmaParaExcluir.anoLetivo}`
            : undefined
        }
        description={
          <p>
            Deseja realmente excluir a turma{' '}
            <strong className="text-carmel-950">{turmaParaExcluir?.nomeTurma}</strong>? Esta ação
            removerá a turma, seus encontros e vínculos associados.
          </p>
        }
        confirmLabel="Excluir Turma"
        variant="danger"
        isProcessing={excluindoId !== null}
        onClose={() => setTurmaParaExcluir(null)}
        onConfirm={handleConfirmarExclusao}
      />

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </>
  );
};
