import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { matriculaService } from '../services/matriculaService';
import { catequizandoService } from '../../catequizandos/services/catequizandoService';
import { turmaService } from '../../turmas/services/turmaService';
import { MatriculaComDetalhes } from '../types/matricula';
import { DadosDetalhamentoCatequizando } from '../../catequizandos/types/catequizando';
import { DadosDetalhamentoTurma } from '../../turmas/types/turma';
import { NovaMatriculaModal } from '../components/NovaMatriculaModal';
import { EditarMatriculaModal } from '../components/EditarMatriculaModal';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { ToastMessage, ToastNotification } from '../../../components/ui/ToastNotification';
import {
  UserPlus,
  Search,
  Trash2,
  GraduationCap,
  UserCheck,
  CheckCircle2,
  ArrowRightLeft,
  Edit2,
  RefreshCw,
  X,
  PauseCircle,
  Layers,
} from 'lucide-react';

const OPCOES_STATUS = [
  { key: 'TODOS', label: 'Todos' },
  { key: 'ATIVA', label: 'Ativas' },
  { key: 'TRANCADA', label: 'Trancadas' },
  { key: 'CONCLUIDA', label: 'Concluídas' },
  { key: 'TRANSFERIDA', label: 'Transferidas' },
] as const;

export const MatriculaList: React.FC = () => {
  const [matriculas, setMatriculas] = useState<MatriculaComDetalhes[]>([]);
  const [catequizandos, setCatequizandos] = useState<DadosDetalhamentoCatequizando[]>([]);
  const [turmas, setTurmas] = useState<DadosDetalhamentoTurma[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<string>('TODOS');
  const [turmaFiltro, setTurmaFiltro] = useState<string>('TODAS');
  const [isNovaModalOpen, setIsNovaModalOpen] = useState(false);
  const [matriculaEmEdicao, setMatriculaEmEdicao] = useState<MatriculaComDetalhes | null>(null);
  const [matriculaParaExcluir, setMatriculaParaExcluir] = useState<MatriculaComDetalhes | null>(
    null
  );
  const [erro, setErro] = useState<any>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const exibirToast = useCallback((tipo: 'success' | 'error', mensagem: string) => {
    setToast({ tipo, mensagem });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const carregarDados = useCallback(async () => {
    setIsLoading(true);
    setErro(null);
    try {
      const [matriculasData, catequizandosData, turmasData] = await Promise.all([
        matriculaService.listar(),
        catequizandoService.listar().catch(() => []),
        turmaService.listar().catch(() => []),
      ]);

      setCatequizandos(catequizandosData);
      setTurmas(turmasData);

      const enriquecidas: MatriculaComDetalhes[] = matriculasData.map((m) => {
        const aluno = catequizandosData.find((c) => c.matricula === m.matriculaCatequizando);
        const turma = turmasData.find((t) => t.id === m.idTurma);
        return {
          ...m,
          nomeCatequizando: m.nomeCatequizando || aluno?.nome,
          cpfCatequizando: m.cpfCatequizando || aluno?.cpf,
          nomeTurma: m.nomeTurma || turma?.nomeTurma,
          anoLetivoTurma: m.anoLetivoTurma || turma?.anoLetivo,
        };
      });

      setMatriculas(enriquecidas);
    } catch (err: any) {
      setErro(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const handleConfirmarExclusao = async () => {
    if (!matriculaParaExcluir) return;
    setExcluindo(true);
    setErro(null);
    try {
      await matriculaService.excluir(matriculaParaExcluir.id);
      setMatriculas((prev) => prev.filter((m) => m.id !== matriculaParaExcluir.id));
      exibirToast('success', 'Matrícula removida com sucesso.');
      setMatriculaParaExcluir(null);
    } catch (err: any) {
      setMatriculaParaExcluir(null);
      setErro(err);
      exibirToast('error', 'Não foi possível excluir a matrícula.');
    } finally {
      setExcluindo(false);
    }
  };

  const totalMatriculas = matriculas.length;
  const ativasCount = matriculas.filter((m) => m.statusMatricula === 'ATIVA').length;
  const trancadasCount = matriculas.filter((m) => m.statusMatricula === 'TRANCADA').length;
  const concluidasCount = matriculas.filter((m) => m.statusMatricula === 'CONCLUIDA').length;

  const matriculasFiltradas = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return matriculas.filter((m) => {
      const matchesBusca =
        !termo ||
        m.id.toString().includes(termo) ||
        m.matriculaCatequizando.toString().includes(termo) ||
        (m.nomeCatequizando && m.nomeCatequizando.toLowerCase().includes(termo)) ||
        (m.cpfCatequizando && m.cpfCatequizando.includes(termo)) ||
        (m.nomeTurma && m.nomeTurma.toLowerCase().includes(termo));

      const matchesStatus = statusFiltro === 'TODOS' || m.statusMatricula === statusFiltro;
      const matchesTurma = turmaFiltro === 'TODAS' || m.idTurma.toString() === turmaFiltro;

      return matchesBusca && matchesStatus && matchesTurma;
    });
  }, [matriculas, busca, statusFiltro, turmaFiltro]);

  const temFiltrosAtivos =
    Boolean(busca.trim()) || statusFiltro !== 'TODOS' || turmaFiltro !== 'TODAS';

  const limparFiltros = () => {
    setBusca('');
    setStatusFiltro('TODOS');
    setTurmaFiltro('TODAS');
  };

  const renderBadgeStatus = (status: string) => {
    switch (status) {
      case 'ATIVA':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            Ativa
          </span>
        );
      case 'TRANCADA':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
            Trancada
          </span>
        );
      case 'TRANSFERIDA':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-purple-50 text-purple-800 border border-purple-200">
            <ArrowRightLeft className="w-3 h-3 text-purple-700" />
            Transferida
          </span>
        );
      case 'CONCLUIDA':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
            <CheckCircle2 className="w-3 h-3 text-sky-700" />
            Concluída
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold bg-carmel-100 text-carmel-800 border border-carmel-200">
            {status}
          </span>
        );
    }
  };

  return (
    <>
      <div className="space-y-6 animate-fadeIn pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight flex items-center gap-2.5">
              <UserCheck className="w-6 h-6 text-gold-600 shrink-0" />
              <span>Matrículas Pastorais</span>
            </h1>
            <p className="text-sm text-carmel-600 mt-1">
              Vínculo de catequizandos às turmas, transferências e situações cadastrais.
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
              <UserPlus className="w-4 h-4" />
              <span>Nova Matrícula</span>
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
              <span>Total de Matrículas</span>
              <Layers className="w-4 h-4 text-carmel-400" />
            </div>
            <div className="font-sans font-bold text-2xl text-carmel-950 mt-1.5">
              {totalMatriculas}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFiltro((prev) => (prev === 'ATIVA' ? 'TODOS' : 'ATIVA'))}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              statusFiltro === 'ATIVA'
                ? 'border-emerald-700 ring-1 ring-emerald-500/30 bg-emerald-50/30'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Ativas</span>
              <UserCheck className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="font-sans font-bold text-2xl text-emerald-700 mt-1.5">
              {ativasCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFiltro((prev) => (prev === 'TRANCADA' ? 'TODOS' : 'TRANCADA'))}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              statusFiltro === 'TRANCADA'
                ? 'border-amber-700 ring-1 ring-amber-500/30 bg-amber-50/30'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-amber-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Trancadas</span>
              <PauseCircle className="w-4 h-4 text-amber-700" />
            </div>
            <div className="font-sans font-bold text-2xl text-amber-700 mt-1.5">
              {trancadasCount}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusFiltro((prev) => (prev === 'CONCLUIDA' ? 'TODOS' : 'CONCLUIDA'))
            }
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              statusFiltro === 'CONCLUIDA'
                ? 'border-sky-700 ring-1 ring-sky-500/30 bg-sky-50/30'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-sky-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Concluídas</span>
              <CheckCircle2 className="w-4 h-4 text-sky-700" />
            </div>
            <div className="font-sans font-bold text-2xl text-sky-700 mt-1.5">
              {concluidasCount}
            </div>
          </button>
        </div>

        <div className="bg-white border border-carmel-200 p-4 rounded-xl shadow-card space-y-3">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-carmel-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por nome do catequizando, matrícula, CPF ou turma..."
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
              {OPCOES_STATUS.map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStatusFiltro(st.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border ${
                    statusFiltro === st.key
                      ? 'bg-carmel-800 text-carmel-50 border-carmel-800'
                      : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                  }`}
                >
                  {st.label}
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
              {matriculasFiltradas.length}{' '}
              {matriculasFiltradas.length === 1 ? 'matrícula exibida' : 'matrículas exibidas'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-carmel-200 rounded-2xl overflow-hidden shadow-card">
          {isLoading ? (
            <div className="p-6 space-y-3 animate-pulse">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-12 bg-carmel-100 rounded-lg" />
              ))}
            </div>
          ) : matriculasFiltradas.length === 0 ? (
            <div className="py-16 text-center p-8 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-carmel-100 text-gold-700 flex items-center justify-center mx-auto">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-carmel-950">
                {temFiltrosAtivos ? 'Nenhuma matrícula encontrada' : 'Nenhuma matrícula registrada'}
              </h3>
              <p className="text-sm text-carmel-600 max-w-sm mx-auto">
                {temFiltrosAtivos
                  ? 'Nenhuma matrícula corresponde aos filtros aplicados.'
                  : 'Ainda não há matrículas registradas. Clique em "Nova Matrícula" para vincular um catequizando.'}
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
                    onClick={() => setIsNovaModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors shadow-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Nova Matrícula</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-carmel-700">
                <thead className="bg-carmel-50 text-[11px] font-semibold uppercase tracking-wider text-carmel-600 border-b border-carmel-200">
                  <tr>
                    <th className="px-5 py-3.5">Catequizando</th>
                    <th className="px-5 py-3.5">Turma Pastoral</th>
                    <th className="px-5 py-3.5">Situação</th>
                    <th className="px-5 py-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-carmel-100">
                  {matriculasFiltradas.map((mat) => (
                    <tr key={mat.id} className="hover:bg-carmel-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-carmel-950 text-sm">
                          {mat.nomeCatequizando || `Catequizando #${mat.matriculaCatequizando}`}
                        </div>
                        <div className="text-[11px] text-carmel-500 font-mono mt-0.5 tabular-nums">
                          Matrícula #{mat.matriculaCatequizando}
                          {mat.cpfCatequizando ? ` • CPF ${mat.cpfCatequizando}` : ''}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-semibold text-carmel-900">
                          {mat.nomeTurma || `Turma #${mat.idTurma}`}
                        </div>
                        {mat.anoLetivoTurma && (
                          <div className="text-[11px] text-gold-700 mt-0.5 font-semibold tabular-nums">
                            Ciclo {mat.anoLetivoTurma}
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-4">{renderBadgeStatus(mat.statusMatricula)}</td>

                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMatriculaEmEdicao(mat)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-carmel-800 hover:text-carmel-50 bg-carmel-50 hover:bg-carmel-800 border border-carmel-200 hover:border-carmel-800 rounded-lg transition-colors font-semibold"
                            title="Alterar situação ou transferir de turma"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Gerenciar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setMatriculaParaExcluir(mat)}
                            className="p-2 text-carmel-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                            title="Excluir matrícula"
                            aria-label={`Excluir matrícula de ${
                              mat.nomeCatequizando || `#${mat.matriculaCatequizando}`
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <NovaMatriculaModal
        isOpen={isNovaModalOpen}
        onClose={() => setIsNovaModalOpen(false)}
        onSuccess={() => {
          carregarDados();
          exibirToast('success', 'Matrícula pastoral confirmada com sucesso.');
        }}
        catequizandos={catequizandos}
        turmas={turmas}
        matriculasExistentes={matriculas}
      />

      <EditarMatriculaModal
        isOpen={Boolean(matriculaEmEdicao)}
        onClose={() => setMatriculaEmEdicao(null)}
        onSuccess={(mensagem) => {
          carregarDados();
          exibirToast('success', mensagem);
        }}
        matricula={matriculaEmEdicao}
        turmas={turmas}
        matriculasExistentes={matriculas}
      />

      <ConfirmModal
        isOpen={Boolean(matriculaParaExcluir)}
        title="Excluir Matrícula?"
        subtitle={
          matriculaParaExcluir
            ? matriculaParaExcluir.nomeTurma || `Turma #${matriculaParaExcluir.idTurma}`
            : undefined
        }
        description={
          <p>
            Deseja realmente remover o vínculo de{' '}
            <strong className="text-carmel-950">
              {matriculaParaExcluir?.nomeCatequizando ||
                `Catequizando #${matriculaParaExcluir?.matriculaCatequizando}`}
            </strong>{' '}
            com esta turma? Esta ação não pode ser desfeita.
          </p>
        }
        confirmLabel="Excluir Matrícula"
        variant="danger"
        isProcessing={excluindo}
        onClose={() => setMatriculaParaExcluir(null)}
        onConfirm={handleConfirmarExclusao}
      />

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </>
  );
};
