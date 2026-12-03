import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Radio,
  Calendar,
  Search,
  UserX,
  UserCheck,
  MessageCircle,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  Maximize2,
  Square,
  Clock,
  FileText,
  Undo2,
  AlertCircle,
} from 'lucide-react';
import {
  AulaComDetalhes,
  DadosFrequenciaAluno,
  DadosFrequenciaAula,
  StatusPresenca,
} from '../types/aula';
import { aulaService } from '../services/aulaService';
import {
  formatarDataBR,
  formatarDataHoraBR,
  formatarHoraBR,
  gerarLinkWhatsApp,
  isAulaAoVivo,
  obterIniciais,
} from '../utils/aulaHelpers';

interface FrequenciaDrawerProps {
  aula: AulaComDetalhes | null;
  onClose: () => void;
  onAtualizado: (aulaAtualizada: AulaComDetalhes) => void;
  onSolicitarEncerrar: (aula: AulaComDetalhes) => void;
  onSolicitarProjetar: (aula: AulaComDetalhes) => void;
  onToast: (tipo: 'success' | 'error', mensagem: string) => void;
}

type AbaFrequencia = 'FALTAS' | 'PRESENTES';

export const FrequenciaDrawer: React.FC<FrequenciaDrawerProps> = ({
  aula,
  onClose,
  onAtualizado,
  onSolicitarEncerrar,
  onSolicitarProjetar,
  onToast,
}) => {
  const [frequencia, setFrequencia] = useState<DadosFrequenciaAula | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaFrequencia>('FALTAS');
  const [busca, setBusca] = useState('');
  const [processandoAlunoId, setProcessandoAlunoId] = useState<number | null>(null);
  const [justificandoAlunoId, setJustificandoAlunoId] = useState<number | null>(null);
  const [textoJustificativa, setTextoJustificativa] = useState('');
  const [pinCopiado, setPinCopiado] = useState(false);

  const aulaId = aula?.id;
  const aulaStatus = aula?.status;
  const aulaPin = aula?.pin;
  const aulaPresentes = aula?.totalPresentes;
  const aulaAusentes = aula?.totalAusentes;

  useEffect(() => {
    if (!aulaId) {
      setFrequencia(null);
      setErro(null);
      setBusca('');
      setJustificandoAlunoId(null);
      return;
    }

    setAbaAtiva('FALTAS');
    setBusca('');
    setJustificandoAlunoId(null);

    let cancelado = false;
    const carregar = async () => {
      setCarregando(true);
      setErro(null);
      try {
        const dados = await aulaService.obterFrequencia(aulaId);
        if (!cancelado) {
          setFrequencia(dados);
        }
      } catch {
        if (!cancelado) {
          setErro('Não foi possível carregar a lista de frequência deste encontro.');
        }
      } finally {
        if (!cancelado) {
          setCarregando(false);
        }
      }
    };

    carregar();
    return () => {
      cancelado = true;
    };
  }, [aulaId, aulaStatus, aulaPin, aulaPresentes, aulaAusentes]);

  useEffect(() => {
    if (!aula) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aula, onClose]);

  const ausentesFiltrados = useMemo(() => {
    const lista = frequencia?.ausentes || [];
    const termo = busca.trim().toLowerCase();
    if (!termo) return lista;
    return lista.filter(
      (a) =>
        a.nomeCompleto.toLowerCase().includes(termo) ||
        (a.observacao && a.observacao.toLowerCase().includes(termo))
    );
  }, [frequencia?.ausentes, busca]);

  const presentesFiltrados = useMemo(() => {
    const lista = frequencia?.presentes || [];
    const termo = busca.trim().toLowerCase();
    if (!termo) return lista;
    return lista.filter(
      (a) =>
        a.nomeCompleto.toLowerCase().includes(termo) ||
        (a.observacao && a.observacao.toLowerCase().includes(termo))
    );
  }, [frequencia?.presentes, busca]);

  if (!aula) return null;

  const dadosResumo = frequencia?.aula || aula;
  const aoVivo = isAulaAoVivo(dadosResumo);
  const nomeTurma = dadosResumo.turmaNome || aula.nomeTurma || `Turma #${dadosResumo.idTurma}`;
  const totalMatriculados = dadosResumo.totalMatriculados ?? aula.totalMatriculados ?? 0;
  const totalPresentes = dadosResumo.totalPresentes ?? aula.totalPresentes ?? 0;
  const totalAusentes = dadosResumo.totalAusentes ?? aula.totalAusentes ?? 0;
  const taxaPresenca =
    dadosResumo.taxaPresenca !== undefined
      ? Math.round(dadosResumo.taxaPresenca)
      : totalMatriculados > 0
        ? Math.round((totalPresentes / totalMatriculados) * 100)
        : 0;

  const sincronizarComPai = (atualizada: DadosFrequenciaAula) => {
    setFrequencia(atualizada);
    const resumo = atualizada.aula;
    onAtualizado({
      ...resumo,
      nomeTurma: resumo.turmaNome || aula.nomeTurma,
      isAtiva: isAulaAoVivo(resumo),
      totalMatriculados: resumo.totalMatriculados ?? 0,
      totalPresentes: resumo.totalPresentes ?? 0,
      totalAusentes: resumo.totalAusentes ?? 0,
      taxaPresenca: resumo.taxaPresenca ?? 0,
      nomesAusentesResumo: resumo.nomesAusentesResumo ?? [],
    });
  };

  const handleAlterarPresenca = async (
    aluno: DadosFrequenciaAluno,
    novoStatus: StatusPresenca,
    observacao?: string
  ) => {
    setProcessandoAlunoId(aluno.catequizandoId);
    try {
      const atualizada = await aulaService.ajustarPresenca(aula.id, aluno.catequizandoId, {
        statusPresenca: novoStatus,
        presente: novoStatus === 'PRESENTE',
        observacao,
      });
      sincronizarComPai(atualizada);
      setJustificandoAlunoId(null);
      setTextoJustificativa('');
      if (novoStatus === 'PRESENTE') {
        onToast('success', `Presença confirmada para ${aluno.nomeCompleto}.`);
      } else if (novoStatus === 'JUSTIFICADA') {
        onToast('success', `Falta de ${aluno.nomeCompleto} registrada como justificada.`);
      } else {
        onToast('success', `Frequência de ${aluno.nomeCompleto} atualizada para falta.`);
      }
    } catch {
      onToast('error', `Não foi possível atualizar a frequência de ${aluno.nomeCompleto}.`);
    } finally {
      setProcessandoAlunoId(null);
    }
  };

  const handleCopiarPin = () => {
    if (!dadosResumo.pin) return;
    navigator.clipboard.writeText(dadosResumo.pin);
    setPinCopiado(true);
    setTimeout(() => setPinCopiado(false), 2000);
  };

  const obterContatoWhatsApp = (aluno: DadosFrequenciaAluno) => {
    const linkAluno = gerarLinkWhatsApp(aluno.telefoneWhatsapp);
    if (linkAluno) {
      return {
        url: linkAluno,
        rotulo: 'WhatsApp',
        detalhe: aluno.telefoneWhatsapp,
      };
    }
    const linkResponsavel = gerarLinkWhatsApp(aluno.telefoneResponsavel);
    if (linkResponsavel) {
      return {
        url: linkResponsavel,
        rotulo: aluno.nomeResponsavel
          ? `WhatsApp (${aluno.nomeResponsavel})`
          : 'WhatsApp (Responsável)',
        detalhe: aluno.telefoneResponsavel,
      };
    }
    return null;
  };

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[60] m-0 bg-carmel-950/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="fixed inset-y-0 right-0 z-[65] m-0 h-[100dvh] w-full max-w-2xl bg-carmel-50 border-l border-carmel-200 shadow-modal flex flex-col animate-fadeIn"
        role="dialog"
        aria-modal="true"
        aria-label={`Frequência de ${nomeTurma}`}
      >
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-carmel-200 space-y-3.5 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                {aoVivo ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <Radio className="w-3 h-3 text-emerald-700 animate-pulse" />
                    <span>Ao Vivo</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-carmel-100 text-carmel-700 border border-carmel-200">
                    Encerrada
                  </span>
                )}

                <span className="inline-flex items-center gap-1 text-xs font-mono text-carmel-600 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-gold-700" />
                  <span>{formatarDataBR(dadosResumo.data)}</span>
                </span>

                {!aoVivo && dadosResumo.encerradoEm && (
                  <span className="text-[11px] text-carmel-500 tabular-nums">
                    • Encerrada em {formatarDataHoraBR(dadosResumo.encerradoEm)}
                  </span>
                )}
              </div>

              <h2 className="font-heading text-xl sm:text-2xl text-carmel-950 leading-snug truncate">
                {nomeTurma}
              </h2>

              <p className="text-xs text-carmel-600 line-clamp-2">
                {dadosResumo.descricaoConteudo || 'Encontro pastoral de catequese'}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-carmel-500 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors shrink-0"
              aria-label="Fechar ficha de frequência"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {aoVivo && dadosResumo.pin && (
            <div className="p-3 rounded-xl bg-carmel-900 text-carmel-50 border border-gold-500/35 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-gold-300 font-semibold">
                    PIN Temporário
                  </div>
                  <div className="font-mono font-bold text-xl tracking-[0.18em] text-gold-200 tabular-nums">
                    {dadosResumo.pin}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopiarPin}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold border border-gold-400/30 transition-colors"
                  >
                    {pinCopiado ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-gold-300" />
                    )}
                    <span>{pinCopiado ? 'Copiado' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSolicitarProjetar({
                        ...aula,
                        ...dadosResumo,
                        nomeTurma,
                        isAtiva: true,
                        totalMatriculados,
                        totalPresentes,
                        totalAusentes,
                        taxaPresenca,
                        nomesAusentesResumo: dadosResumo.nomesAusentesResumo ?? [],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold border border-gold-400/30 transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-gold-300" />
                    <span>Projetar</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onSolicitarEncerrar({
                    ...aula,
                    ...dadosResumo,
                    nomeTurma,
                    isAtiva: true,
                    totalMatriculados,
                    totalPresentes,
                    totalAusentes,
                    taxaPresenca,
                    nomesAusentesResumo: dadosResumo.nomesAusentesResumo ?? [],
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-800 hover:bg-red-700 text-white text-xs font-semibold border border-red-400/35 transition-colors"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Encerrar Encontro</span>
              </button>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-carmel-50 border border-carmel-200 space-y-2 tabular-nums">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-semibold text-emerald-800">
                  {totalPresentes} {totalPresentes === 1 ? 'presente' : 'presentes'}
                </span>
                <span className="text-carmel-300">•</span>
                <span
                  className={`font-semibold ${
                    totalAusentes > 0 ? 'text-amber-900' : 'text-carmel-600'
                  }`}
                >
                  {totalAusentes} {totalAusentes === 1 ? 'falta' : 'faltas'}
                </span>
              </div>
              <span className="font-mono font-bold text-carmel-900">
                {taxaPresenca}% de presença
              </span>
            </div>

            <div className="h-2 rounded-full bg-carmel-200/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, taxaPresenca))}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-carmel-100/80 border border-carmel-200 self-start">
              <button
                type="button"
                onClick={() => setAbaAtiva('FALTAS')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                  abaAtiva === 'FALTAS'
                    ? 'bg-carmel-800 text-carmel-50 shadow-sm'
                    : 'text-carmel-700 hover:text-carmel-950'
                }`}
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Faltas ({totalAusentes})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaAtiva('PRESENTES')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                  abaAtiva === 'PRESENTES'
                    ? 'bg-carmel-800 text-carmel-50 shadow-sm'
                    : 'text-carmel-700 hover:text-carmel-950'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Presentes ({totalPresentes})</span>
              </button>
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-carmel-400 pointer-events-none" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Filtrar catequizando..."
                className="w-full pl-8 pr-3 py-1.5 bg-carmel-50/80 border border-carmel-200 rounded-lg text-xs text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-3">
          {carregando ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-carmel-200 rounded-xl p-4 animate-pulse flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-9 h-9 rounded-lg bg-carmel-100 shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-3.5 bg-carmel-100 rounded w-1/2" />
                      <div className="h-3 bg-carmel-100 rounded w-1/3" />
                    </div>
                  </div>
                  <div className="h-8 bg-carmel-100 rounded-lg w-28" />
                </div>
              ))}
            </div>
          ) : erro ? (
            <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold">Erro ao carregar frequência</div>
                <p className="text-xs text-red-800">{erro}</p>
              </div>
            </div>
          ) : abaAtiva === 'FALTAS' ? (
            ausentesFiltrados.length === 0 ? (
              <div className="py-12 px-6 text-center bg-white border border-carmel-200 rounded-2xl space-y-2.5 shadow-card">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-carmel-950">
                  {busca.trim()
                    ? 'Nenhum ausente encontrado para esta busca'
                    : 'Todos os catequizandos estiveram presentes neste encontro'}
                </h3>
                <p className="text-xs text-carmel-600 max-w-sm mx-auto">
                  {busca.trim()
                    ? 'Limpe o campo de busca para visualizar toda a turma.'
                    : 'Nenhuma falta registrada para esta turma.'}
                </p>
              </div>
            ) : (
              ausentesFiltrados.map((aluno) => {
                const contato = obterContatoWhatsApp(aluno);
                const ocupado = processandoAlunoId === aluno.catequizandoId;
                const justificada = aluno.statusPresenca === 'JUSTIFICADA';
                const abrindoJustificativa = justificandoAlunoId === aluno.catequizandoId;

                return (
                  <div
                    key={aluno.catequizandoId}
                    className="bg-white border border-carmel-200 rounded-xl p-4 shadow-card space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                            justificada
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : 'bg-amber-50 text-amber-900 border-amber-200'
                          }`}
                        >
                          {obterIniciais(aluno.nomeCompleto)}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-carmel-950">
                              {aluno.nomeCompleto}
                            </span>
                            {justificada ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                                Falta Justificada
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                                Ausente
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-carmel-600 flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-[11px] text-carmel-500 tabular-nums">
                              Matrícula #{aluno.catequizandoId}
                            </span>
                            {contato ? (
                              <a
                                href={contato.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition-colors"
                                title={`Abrir conversa com ${contato.detalhe}`}
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>{contato.rotulo}</span>
                              </a>
                            ) : (
                              <span className="text-[11px] text-carmel-400">
                                Sem WhatsApp cadastrado
                              </span>
                            )}
                          </div>

                          {aluno.observacao && (
                            <div className="text-xs text-carmel-700 bg-carmel-50 border border-carmel-200 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-gold-700 shrink-0 mt-0.5" />
                              <span>{aluno.observacao}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (abrindoJustificativa) {
                              setJustificandoAlunoId(null);
                            } else {
                              setJustificandoAlunoId(aluno.catequizandoId);
                              setTextoJustificativa(aluno.observacao || '');
                            }
                          }}
                          disabled={ocupado}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-carmel-700 hover:text-carmel-950 bg-carmel-50 hover:bg-carmel-100 border border-carmel-200 transition-colors disabled:opacity-50"
                        >
                          {justificada ? 'Editar justificativa' : 'Justificar'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAlterarPresenca(aluno, 'PRESENTE')}
                          disabled={ocupado}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors shadow-sm disabled:opacity-50"
                        >
                          {ocupado ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
                          )}
                          <span>Marcar presença</span>
                        </button>
                      </div>
                    </div>

                    {abrindoJustificativa && (
                      <div className="pt-3 border-t border-carmel-100 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={textoJustificativa}
                          onChange={(e) => setTextoJustificativa(e.target.value)}
                          placeholder="Motivo da falta (ex: Atestado médico, viagem em família...)"
                          className="flex-1 px-3 py-1.5 bg-carmel-50 border border-carmel-200 rounded-lg text-xs text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                        />
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => setJustificandoAlunoId(null)}
                            className="px-2.5 py-1.5 text-xs font-semibold text-carmel-600 hover:text-carmel-950 rounded-lg"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() =>
                              handleAlterarPresenca(
                                aluno,
                                'JUSTIFICADA',
                                textoJustificativa.trim() || 'Falta justificada pela família'
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            Salvar justificativa
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : presentesFiltrados.length === 0 ? (
            <div className="py-12 px-6 text-center bg-white border border-carmel-200 rounded-2xl space-y-2.5 shadow-card">
              <div className="w-11 h-11 rounded-xl bg-carmel-100 text-gold-700 flex items-center justify-center mx-auto">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-carmel-950">
                {busca.trim()
                  ? 'Nenhum presente encontrado para esta busca'
                  : 'Nenhuma presença registrada ainda'}
              </h3>
              <p className="text-xs text-carmel-600 max-w-sm mx-auto">
                {busca.trim()
                  ? 'Limpe o campo de busca para visualizar todos os presentes.'
                  : aoVivo
                    ? 'À medida que os catequizandos informarem o PIN ou você confirmar manualmente, os nomes aparecerão aqui.'
                    : 'Use a aba Faltas para registrar manualmente quem esteve presente.'}
              </p>
            </div>
          ) : (
            presentesFiltrados.map((aluno) => {
              const ocupado = processandoAlunoId === aluno.catequizandoId;
              return (
                <div
                  key={aluno.catequizandoId}
                  className="bg-white border border-carmel-200 rounded-xl px-4 py-3.5 shadow-card flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">
                      {obterIniciais(aluno.nomeCompleto)}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-carmel-950 truncate">
                        {aluno.nomeCompleto}
                      </div>
                      <div className="text-xs text-carmel-600 flex items-center gap-2 flex-wrap tabular-nums">
                        <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                          <Clock className="w-3 h-3" />
                          <span>
                            {aluno.horarioRegistro
                              ? `Registrado às ${formatarHoraBR(aluno.horarioRegistro)}`
                              : 'Presença confirmada'}
                          </span>
                        </span>
                        {aluno.observacao && (
                          <span className="text-carmel-500">• {aluno.observacao}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAlterarPresenca(aluno, 'AUSENTE')}
                    disabled={ocupado}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-carmel-600 hover:text-red-700 hover:bg-red-50 border border-carmel-200 hover:border-red-200 transition-colors shrink-0 disabled:opacity-50"
                    title="Reverter presença para falta"
                  >
                    {ocupado ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Undo2 className="w-3.5 h-3.5" />
                    )}
                    <span>Marcar falta</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>,
    document.body
  );
};
