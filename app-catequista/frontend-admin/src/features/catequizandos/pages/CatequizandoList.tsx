import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { catequizandoService } from '../services/catequizandoService';
import { DadosDetalhamentoCatequizando } from '../types/catequizando';
import { CatequizandoDrawer } from '../components/CatequizandoDrawer';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { ToastMessage, ToastNotification } from '../../../components/ui/ToastNotification';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import { calcularIdade, gerarLinkWhatsApp } from '../../fila-espera/utils/filaHelpers';
import {
  UserPlus,
  Search,
  Edit2,
  Trash2,
  Users,
  RefreshCw,
  MessageCircle,
  FileCheck2,
  Eye,
  X,
  Paperclip,
  Droplets,
  Sparkles,
} from 'lucide-react';

type FiltroSacramento = 'TODOS' | 'BATIZADO' | 'NAO_BATIZADO' | 'COM_COMUNHAO' | 'COM_COMPROVANTES';

export const CatequizandoList: React.FC = () => {
  const [catequizandos, setCatequizandos] = useState<DadosDetalhamentoCatequizando[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroSacramento, setFiltroSacramento] = useState<FiltroSacramento>('TODOS');
  const [erro, setErro] = useState<any>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [fichaSelecionada, setFichaSelecionada] = useState<DadosDetalhamentoCatequizando | null>(
    null
  );
  const [paraExcluir, setParaExcluir] = useState<DadosDetalhamentoCatequizando | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const exibirToast = useCallback((tipo: 'success' | 'error', mensagem: string) => {
    setToast({ tipo, mensagem });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const carregarCatequizandos = useCallback(async () => {
    setIsLoading(true);
    setErro(null);
    try {
      const data = await catequizandoService.listar();
      setCatequizandos(data);
    } catch (err: any) {
      setErro(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarCatequizandos();
  }, [carregarCatequizandos]);

  const handleConfirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    setErro(null);
    try {
      await catequizandoService.excluir(paraExcluir.matricula);
      setCatequizandos((prev) => prev.filter((c) => c.matricula !== paraExcluir.matricula));
      if (fichaSelecionada?.matricula === paraExcluir.matricula) {
        setFichaSelecionada(null);
      }
      exibirToast('success', `Cadastro de "${paraExcluir.nome}" excluído com sucesso.`);
      setParaExcluir(null);
    } catch (err: any) {
      setParaExcluir(null);
      if (err.response && (err.response.status === 500 || err.response.status === 409)) {
        exibirToast(
          'error',
          'Não é possível excluir este catequizando pois possui registros de matrícula ou chamada vinculados.'
        );
      } else {
        setErro(err);
        exibirToast('error', 'Não foi possível excluir o catequizando.');
      }
    } finally {
      setExcluindo(false);
    }
  };

  const metricas = useMemo(() => {
    const total = catequizandos.length;
    const batizados = catequizandos.filter((c) => Boolean(c.batizado)).length;
    const comComunhao = catequizandos.filter((c) => Boolean(c.primeiraComunhao)).length;
    const comComprovantes = catequizandos.filter((c) =>
      Boolean(c.urlCertidaoBatismo || c.urlComprovanteComunhao)
    ).length;
    return { total, batizados, comComunhao, comComprovantes };
  }, [catequizandos]);

  const catequizandosFiltrados = useMemo(() => {
    const termo = busca.toLowerCase().trim();
    return catequizandos.filter((c) => {
      const matchBusca =
        !termo ||
        c.nome.toLowerCase().includes(termo) ||
        (c.cpf && c.cpf.includes(termo)) ||
        c.matricula.toString().includes(termo) ||
        (c.email && c.email.toLowerCase().includes(termo)) ||
        (c.telefone && c.telefone.includes(termo)) ||
        (c.nomePai && c.nomePai.toLowerCase().includes(termo)) ||
        (c.nomeMae && c.nomeMae.toLowerCase().includes(termo));

      const matchSac =
        filtroSacramento === 'TODOS' ||
        (filtroSacramento === 'BATIZADO' && Boolean(c.batizado)) ||
        (filtroSacramento === 'NAO_BATIZADO' && !c.batizado) ||
        (filtroSacramento === 'COM_COMUNHAO' && Boolean(c.primeiraComunhao)) ||
        (filtroSacramento === 'COM_COMPROVANTES' &&
          Boolean(c.urlCertidaoBatismo || c.urlComprovanteComunhao));

      return matchBusca && matchSac;
    });
  }, [catequizandos, busca, filtroSacramento]);

  const temFiltrosAtivos = Boolean(busca.trim()) || filtroSacramento !== 'TODOS';

  const limparFiltros = () => {
    setBusca('');
    setFiltroSacramento('TODOS');
  };

  return (
    <>
      <div className="space-y-6 animate-fadeIn pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight flex items-center gap-2.5">
              <Users className="w-6 h-6 text-gold-600 shrink-0" />
              <span>Catequizandos</span>
            </h1>
            <p className="text-sm text-carmel-600 mt-1">
              Cadastro geral, filiação, sacramentos e documentação dos catequizandos da paróquia.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={carregarCatequizandos}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white hover:bg-carmel-100 text-carmel-800 text-xs font-semibold transition-colors border border-carmel-200 shadow-card disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-gold-700' : ''}`}
              />
              <span>Atualizar</span>
            </button>

            <Link
              to="/catequizandos/novo"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-sm transition-colors shadow-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>Novo Catequizando</span>
            </Link>
          </div>
        </div>

        {erro && <ApiErrorAlert error={erro} onRetry={carregarCatequizandos} />}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
          <button
            type="button"
            onClick={() => setFiltroSacramento('TODOS')}
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroSacramento === 'TODOS'
                ? 'border-carmel-800 ring-1 ring-carmel-800/20'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-carmel-600 text-[11px] font-semibold uppercase tracking-wider">
              <span>Total Cadastrados</span>
              <Users className="w-4 h-4 text-carmel-400" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {metricas.total}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setFiltroSacramento((prev) => (prev === 'BATIZADO' ? 'TODOS' : 'BATIZADO'))
            }
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroSacramento === 'BATIZADO'
                ? 'border-emerald-700 ring-1 ring-emerald-500/30 bg-emerald-50/30'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-emerald-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Batizados</span>
              <Droplets className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-emerald-800">
              {metricas.batizados}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setFiltroSacramento((prev) => (prev === 'COM_COMUNHAO' ? 'TODOS' : 'COM_COMUNHAO'))
            }
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroSacramento === 'COM_COMUNHAO'
                ? 'border-sky-700 ring-1 ring-sky-500/30 bg-sky-50/30'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-sky-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Com 1ª Comunhão</span>
              <Sparkles className="w-4 h-4 text-sky-700" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-sky-800">
              {metricas.comComunhao}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setFiltroSacramento((prev) =>
                prev === 'COM_COMPROVANTES' ? 'TODOS' : 'COM_COMPROVANTES'
              )
            }
            className={`text-left bg-white border rounded-xl p-4 shadow-card transition-all ${
              filtroSacramento === 'COM_COMPROVANTES'
                ? 'border-gold-600 ring-1 ring-gold-500/35 bg-gold-50/40'
                : 'border-carmel-200 hover:border-gold-400'
            }`}
          >
            <div className="flex items-center justify-between text-gold-800 text-[11px] font-semibold uppercase tracking-wider">
              <span>Com Comprovantes</span>
              <FileCheck2 className="w-4 h-4 text-gold-700" />
            </div>
            <div className="mt-1.5 font-sans font-bold text-2xl text-carmel-950">
              {metricas.comComprovantes}
            </div>
          </button>
        </div>

        <div className="bg-white border border-carmel-200 p-4 rounded-xl shadow-card space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-carmel-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, matrícula, pais, CPF, e-mail ou WhatsApp..."
              className="w-full pl-10 pr-4 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-carmel-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'TODOS', label: 'Todos' },
                  { key: 'BATIZADO', label: 'Batizados' },
                  { key: 'NAO_BATIZADO', label: 'Não batizados' },
                  { key: 'COM_COMUNHAO', label: 'Com 1ª Comunhão' },
                  { key: 'COM_COMPROVANTES', label: 'Com comprovantes' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFiltroSacramento(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                    filtroSacramento === opt.key
                      ? 'bg-carmel-800 text-carmel-50 border-carmel-800'
                      : 'bg-carmel-50 text-carmel-700 border-carmel-200 hover:bg-carmel-100 hover:text-carmel-950'
                  }`}
                >
                  {opt.label}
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
              {catequizandosFiltrados.length}{' '}
              {catequizandosFiltrados.length === 1
                ? 'catequizando exibido'
                : 'catequizandos exibidos'}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="bg-white border border-carmel-200 rounded-2xl p-6 shadow-card space-y-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-12 bg-carmel-100 rounded-xl" />
            ))}
          </div>
        ) : catequizandosFiltrados.length === 0 ? (
          <div className="py-16 text-center bg-white border border-carmel-200 rounded-2xl p-8 space-y-3 shadow-card">
            <div className="w-12 h-12 rounded-2xl bg-carmel-100 text-gold-700 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-carmel-950">
              {temFiltrosAtivos
                ? 'Nenhum catequizando encontrado'
                : 'Nenhum catequizando cadastrado'}
            </h3>
            <p className="text-sm text-carmel-600 max-w-md mx-auto">
              {temFiltrosAtivos
                ? 'Nenhum cadastro corresponde aos filtros aplicados no momento.'
                : 'Cadastre manualmente um catequizando ou aprove uma pré-matrícula pela Fila de Espera.'}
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
                <Link
                  to="/catequizandos/novo"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors shadow-sm"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Novo Catequizando</span>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="hidden md:block bg-white border border-carmel-200 rounded-2xl overflow-hidden shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-carmel-700">
                  <thead className="bg-carmel-50 text-[11px] font-semibold uppercase tracking-wider text-carmel-600 border-b border-carmel-200">
                    <tr>
                      <th className="px-5 py-3.5">Catequizando</th>
                      <th className="px-5 py-3.5">Contato</th>
                      <th className="px-5 py-3.5">Sacramentos</th>
                      <th className="px-5 py-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-carmel-100">
                    {catequizandosFiltrados.map((aluno) => {
                      const idade = calcularIdade(aluno.dataNascimento);
                      const waLink = gerarLinkWhatsApp(aluno.telefone);
                      return (
                        <tr
                          key={aluno.matricula}
                          onClick={() => setFichaSelecionada(aluno)}
                          className="hover:bg-carmel-50/70 transition-colors cursor-pointer"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-carmel-100 border border-carmel-200 text-carmel-800 font-bold text-xs flex items-center justify-center shrink-0">
                                {aluno.nome.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-sm text-carmel-950 truncate">
                                  {aluno.nome}
                                  {idade !== null && (
                                    <span className="ml-1.5 font-normal text-xs text-carmel-500 tabular-nums">
                                      ({idade} anos)
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-carmel-500 font-mono tabular-nums">
                                  Matrícula #{aluno.matricula}
                                  {aluno.cpf ? ` • CPF ${aluno.cpf}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 tabular-nums">
                                <span className="text-carmel-800 font-medium">
                                  {aluno.telefone || 'Sem telefone'}
                                </span>
                                {waLink && (
                                  <a
                                    href={waLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Abrir WhatsApp de ${aluno.nome}`}
                                    title="Abrir conversa no WhatsApp"
                                    className="p-1 rounded-md text-emerald-700 hover:bg-emerald-50 transition-colors"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                              <div className="text-[11px] text-carmel-500 truncate max-w-[220px]">
                                {aluno.email || 'Sem e-mail'}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                  aluno.batizado
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-carmel-50 text-carmel-500 border-carmel-200'
                                }`}
                              >
                                <span>{aluno.batizado ? 'Batizado' : 'Sem Batismo'}</span>
                                {aluno.urlCertidaoBatismo && (
                                  <Paperclip className="w-3 h-3 text-emerald-700" />
                                )}
                              </span>

                              {aluno.primeiraComunhao && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                                  <span>1ª Comunhão</span>
                                  {aluno.urlComprovanteComunhao && (
                                    <Paperclip className="w-3 h-3 text-sky-700" />
                                  )}
                                </span>
                              )}
                            </div>
                          </td>

                          <td
                            className="px-5 py-3.5 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setFichaSelecionada(aluno)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-carmel-50 hover:bg-carmel-800 text-carmel-800 hover:text-carmel-50 border border-carmel-200 hover:border-carmel-800 text-xs font-semibold transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver ficha</span>
                              </button>

                              <Link
                                to={`/catequizandos/${aluno.matricula}/editar`}
                                className="p-2 text-carmel-600 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors"
                                title="Editar cadastro"
                                aria-label={`Editar cadastro de ${aluno.nome}`}
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </Link>

                              <button
                                type="button"
                                onClick={() => setParaExcluir(aluno)}
                                className="p-2 text-carmel-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                title="Excluir cadastro"
                                aria-label={`Excluir cadastro de ${aluno.nome}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:hidden">
              {catequizandosFiltrados.map((aluno) => {
                const idade = calcularIdade(aluno.dataNascimento);
                const waLink = gerarLinkWhatsApp(aluno.telefone);
                return (
                  <div
                    key={aluno.matricula}
                    className="bg-white border border-carmel-200 rounded-2xl p-4 shadow-card space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-carmel-950">
                          {aluno.nome}
                          {idade !== null && (
                            <span className="ml-1.5 font-normal text-xs text-carmel-500 tabular-nums">
                              ({idade} anos)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-carmel-500 tabular-nums">
                          Matrícula #{aluno.matricula}
                          {aluno.cpf ? ` • CPF ${aluno.cpf}` : ''}
                        </div>
                      </div>

                      {waLink && (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir WhatsApp de ${aluno.nome}`}
                          className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          aluno.batizado
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-carmel-50 text-carmel-500 border-carmel-200'
                        }`}
                      >
                        <span>{aluno.batizado ? 'Batizado' : 'Sem Batismo'}</span>
                        {aluno.urlCertidaoBatismo && <Paperclip className="w-3 h-3" />}
                      </span>
                      {aluno.primeiraComunhao && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                          <span>1ª Comunhão</span>
                          {aluno.urlComprovanteComunhao && <Paperclip className="w-3 h-3" />}
                        </span>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-carmel-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setFichaSelecionada(aluno)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-gold-300" />
                        <span>Ver ficha</span>
                      </button>
                      <Link
                        to={`/catequizandos/${aluno.matricula}/editar`}
                        aria-label={`Editar cadastro de ${aluno.nome}`}
                        className="p-2 text-carmel-700 bg-carmel-50 border border-carmel-200 rounded-lg"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setParaExcluir(aluno)}
                        aria-label={`Excluir cadastro de ${aluno.nome}`}
                        className="p-2 text-red-700 bg-red-50 border border-red-200 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <CatequizandoDrawer
        catequizando={fichaSelecionada}
        onClose={() => setFichaSelecionada(null)}
      />

      <ConfirmModal
        isOpen={Boolean(paraExcluir)}
        title="Excluir Catequizando?"
        subtitle={paraExcluir ? `Matrícula #${paraExcluir.matricula}` : undefined}
        description={
          <p>
            Tem certeza que deseja excluir o cadastro de{' '}
            <strong className="text-carmel-950">{paraExcluir?.nome}</strong>? Esta ação não pode ser
            desfeita e será bloqueada caso existam presenças ou matrículas vinculadas.
          </p>
        }
        confirmLabel="Excluir Cadastro"
        variant="danger"
        isProcessing={excluindo}
        onClose={() => setParaExcluir(null)}
        onConfirm={handleConfirmarExclusao}
      />

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </>
  );
};
