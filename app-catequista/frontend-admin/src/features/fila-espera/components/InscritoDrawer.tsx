import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Calendar,
  MapPin,
  Mail,
  Phone,
  Copy,
  Check,
  MessageCircle,
  User,
  Users,
  FileCheck2,
  Save,
  Loader2,
  CheckCircle2,
  ArchiveX,
  RotateCcw,
  GraduationCap,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { FilaEsperaItem } from '../types/filaEspera';
import { DadosDetalhamentoTurma } from '../../turmas/types/turma';
import { ComprovanteCard } from './ComprovanteCard';
import { ComprovanteViewerModal } from './ComprovanteViewerModal';
import {
  calcularIdade,
  formatarDataBR,
  formatarDataHoraBR,
  gerarLinkWhatsApp,
  normalizarStatusGrupo,
  obterNomeInscrito,
  obterTelefoneInscrito,
} from '../utils/filaHelpers';

interface InscritoDrawerProps {
  inscrito: FilaEsperaItem | null;
  posicaoFila: number | null;
  turmas: DadosDetalhamentoTurma[];
  onClose: () => void;
  onSalvarObservacoes: (id: number, observacoes: string) => Promise<void>;
  onAprovarEAlocar: (id: number, idTurma: number, observacoes: string) => Promise<void>;
  onRejeitar: (id: number, observacoes: string) => Promise<void>;
  onReabrir: (id: number) => Promise<void>;
}

const STATUS_BADGE: Record<'PENDENTE' | 'ALOCADO' | 'REJEITADO', { label: string; cls: string }> = {
  PENDENTE: {
    label: 'Pendente',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  ALOCADO: {
    label: 'Alocado',
    cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  REJEITADO: {
    label: 'Recusado / Arquivado',
    cls: 'bg-red-50 text-red-800 border-red-200',
  },
};

export const InscritoDrawer: React.FC<InscritoDrawerProps> = ({
  inscrito,
  posicaoFila,
  turmas,
  onClose,
  onSalvarObservacoes,
  onAprovarEAlocar,
  onRejeitar,
  onReabrir,
}) => {
  const [observacoes, setObservacoes] = useState('');
  const [turmaSelecionadaId, setTurmaSelecionadaId] = useState<number | ''>('');
  const [confirmandoRecusa, setConfirmandoRecusa] = useState(false);
  const [salvandoObs, setSalvandoObs] = useState(false);
  const [processandoAcao, setProcessandoAcao] = useState(false);
  const [copiadoKey, setCopiadoKey] = useState<string | null>(null);
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [viewerState, setViewerState] = useState<{
    open: boolean;
    url: string | null;
    titulo: string;
    forcarPdf: boolean;
  }>({ open: false, url: null, titulo: '', forcarPdf: false });

  useEffect(() => {
    if (inscrito) {
      setObservacoes(inscrito.observacoesInternas || '');
      setTurmaSelecionadaId(inscrito.turmaAlocadaId || '');
      setConfirmandoRecusa(false);
      setErroLocal(null);
    }
  }, [inscrito]);

  useEffect(() => {
    if (!inscrito) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !viewerState.open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inscrito, viewerState.open, onClose]);

  if (!inscrito) return null;

  const nome = obterNomeInscrito(inscrito);
  const telefone = obterTelefoneInscrito(inscrito);
  const whatsappUrl = gerarLinkWhatsApp(telefone);
  const whatsappPai = gerarLinkWhatsApp(inscrito.telefonePai);
  const whatsappMae = gerarLinkWhatsApp(inscrito.telefoneMae);
  const idade = calcularIdade(inscrito.dataNascimento);
  const grupoStatus = normalizarStatusGrupo(inscrito.status);
  const badge = STATUS_BADGE[grupoStatus];

  const handleCopiar = (texto: string, chave: string) => {
    navigator.clipboard.writeText(texto);
    setCopiadoKey(chave);
    setTimeout(() => setCopiadoKey(null), 2000);
  };

  const handleSalvarObsClick = async () => {
    setErroLocal(null);
    setSalvandoObs(true);
    try {
      await onSalvarObservacoes(inscrito.id, observacoes);
    } catch {
      setErroLocal('Não foi possível salvar as observações internas.');
    } finally {
      setSalvandoObs(false);
    }
  };

  const handleAprovarClick = async () => {
    setErroLocal(null);
    if (!turmaSelecionadaId) {
      setErroLocal('Selecione a turma pastoral antes de aprovar e alocar o(a) catequizando(a).');
      return;
    }
    setProcessandoAcao(true);
    try {
      await onAprovarEAlocar(inscrito.id, Number(turmaSelecionadaId), observacoes);
    } catch {
      setErroLocal('Erro ao aprovar e alocar na turma selecionada.');
    } finally {
      setProcessandoAcao(false);
    }
  };

  const handleConfirmarRecusa = async () => {
    setErroLocal(null);
    setProcessandoAcao(true);
    try {
      await onRejeitar(inscrito.id, observacoes);
      setConfirmandoRecusa(false);
    } catch {
      setErroLocal('Erro ao recusar/arquivar a pré-matrícula.');
    } finally {
      setProcessandoAcao(false);
    }
  };

  const handleReabrirClick = async () => {
    setErroLocal(null);
    setProcessandoAcao(true);
    try {
      await onReabrir(inscrito.id);
    } catch {
      setErroLocal('Não foi possível reabrir esta inscrição.');
    } finally {
      setProcessandoAcao(false);
    }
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
        aria-label={`Ficha de ${nome}`}
      >
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-carmel-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {posicaoFila !== null && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-carmel-100 text-carmel-800 border border-carmel-200 tabular-nums">
                  #{posicaoFila} na fila
                </span>
              )}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${badge.cls}`}
              >
                {badge.label}
              </span>
              {inscrito.tallyResponseId && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gold-100 text-gold-800 border border-gold-200">
                  Via Tally
                </span>
              )}
            </div>

            <h2 className="font-heading text-xl sm:text-2xl text-carmel-950 leading-snug truncate">
              {nome}
            </h2>

            <div className="flex items-center gap-3 text-xs text-carmel-600 flex-wrap tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-gold-700" />
                Enviado em{' '}
                {formatarDataHoraBR(
                  inscrito.dataEnvioTally || inscrito.criadoEm,
                  inscrito.dataSolicitacao
                )}
              </span>
              {inscrito.sacramentoDesejado && (
                <span className="text-gold-700 font-semibold">• {inscrito.sacramentoDesejado}</span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-carmel-500 hover:text-carmel-950 hover:bg-carmel-100 transition-colors shrink-0"
            title="Fechar ficha"
            aria-label="Fechar ficha"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {erroLocal && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>{erroLocal}</span>
            </div>
          )}

          <section className="bg-white border border-carmel-200 rounded-xl p-5 shadow-card space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700 flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>Dados do(a) Catequizando(a)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-carmel-500">
                  Data de nascimento
                </div>
                <div className="mt-1 font-medium text-carmel-950 flex items-center gap-2 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                  <span>{formatarDataBR(inscrito.dataNascimento)}</span>
                  {idade !== null && (
                    <span className="px-2 py-0.5 rounded bg-carmel-100 text-carmel-800 text-xs font-semibold">
                      {idade} {idade === 1 ? 'ano' : 'anos'}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-carmel-500">
                  Telefone / WhatsApp
                </div>
                <div className="mt-1 flex items-center gap-2 flex-wrap tabular-nums">
                  {telefone ? (
                    <>
                      <span className="font-medium text-carmel-950 inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-gold-700" />
                        {telefone}
                      </span>
                      {whatsappUrl && (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </>
                  ) : (
                    <span className="text-carmel-500 text-xs">Não informado</span>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-carmel-500">
                  E-mail
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  {inscrito.email ? (
                    <>
                      <span className="font-medium text-carmel-950 inline-flex items-center gap-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                        <span className="truncate">{inscrito.email}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopiar(inscrito.email!, 'email')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-carmel-50 hover:bg-carmel-100 text-carmel-800 border border-carmel-200 text-xs font-semibold shrink-0 transition-colors"
                      >
                        {copiadoKey === 'email' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-700" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <span className="text-carmel-500 text-xs">Não informado</span>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-carmel-500">
                  Endereço completo & CEP
                </div>
                <div className="mt-1 flex items-start gap-1.5 text-carmel-900">
                  <MapPin className="w-3.5 h-3.5 text-gold-700 shrink-0 mt-1" />
                  <div className="text-sm leading-relaxed">
                    {inscrito.enderecoCompleto || inscrito.cep ? (
                      <>
                        <span>{inscrito.enderecoCompleto || 'Endereço não informado'}</span>
                        {inscrito.cep && (
                          <span className="ml-2 inline-block px-2 py-0.5 rounded bg-carmel-50 border border-carmel-200 font-mono text-xs text-carmel-700 tabular-nums">
                            CEP {inscrito.cep}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-carmel-500 text-xs">Não informado</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-xl p-5 shadow-card space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700 flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>Filiação (Pai e Mãe)</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-carmel-50/70 border border-carmel-200 space-y-2 text-xs">
                <div className="font-bold text-carmel-800 uppercase tracking-wider text-[11px]">
                  Pai
                </div>
                <div>
                  <span className="text-carmel-500 block">Nome completo</span>
                  <span
                    className={
                      inscrito.nomePai ? 'font-semibold text-sm text-carmel-950' : 'text-carmel-500'
                    }
                  >
                    {inscrito.nomePai || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Estado civil</span>
                  <span
                    className={
                      inscrito.estadoCivilPai ? 'font-medium text-carmel-900' : 'text-carmel-500'
                    }
                  >
                    {inscrito.estadoCivilPai || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Telefone / WhatsApp</span>
                  {inscrito.telefonePai ? (
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap tabular-nums">
                      <span className="font-medium text-carmel-900">{inscrito.telefonePai}</span>
                      {whatsappPai && (
                        <a
                          href={whatsappPai}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Abrir</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="text-carmel-500">Não informado</span>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-carmel-50/70 border border-carmel-200 space-y-2 text-xs">
                <div className="font-bold text-carmel-800 uppercase tracking-wider text-[11px]">
                  Mãe
                </div>
                <div>
                  <span className="text-carmel-500 block">Nome completo</span>
                  <span
                    className={
                      inscrito.nomeMae ? 'font-semibold text-sm text-carmel-950' : 'text-carmel-500'
                    }
                  >
                    {inscrito.nomeMae || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Estado civil</span>
                  <span
                    className={
                      inscrito.estadoCivilMae ? 'font-medium text-carmel-900' : 'text-carmel-500'
                    }
                  >
                    {inscrito.estadoCivilMae || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Telefone / WhatsApp</span>
                  {inscrito.telefoneMae ? (
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap tabular-nums">
                      <span className="font-medium text-carmel-900">{inscrito.telefoneMae}</span>
                      {whatsappMae && (
                        <a
                          href={whatsappMae}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Abrir</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <span className="text-carmel-500">Não informado</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-xl p-5 shadow-card space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4" />
              <span>Sacramentos e Comprovantes</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ComprovanteCard
                titulo="Batismo"
                possuiSacramento={Boolean(inscrito.batizado)}
                labelSim="Batizado(a)"
                labelNao="Não batizado(a)"
                urlComprovante={inscrito.urlCertidaoBatismo}
                onAbrirVisualizador={(url, titulo, forcarPdf) =>
                  setViewerState({ open: true, url, titulo, forcarPdf })
                }
              />

              <ComprovanteCard
                titulo="1ª Comunhão"
                possuiSacramento={Boolean(inscrito.primeiraComunhao)}
                labelSim="Realizada"
                labelNao="Não realizada"
                urlComprovante={inscrito.urlComprovanteComunhao}
                onAbrirVisualizador={(url, titulo, forcarPdf) =>
                  setViewerState({ open: true, url, titulo, forcarPdf })
                }
              />
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-xl p-5 shadow-card space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="drawer-obs-internas"
                className="text-xs font-bold uppercase tracking-wider text-gold-700"
              >
                Observações Internas da Triagem
              </label>
              <button
                type="button"
                onClick={handleSalvarObsClick}
                disabled={salvandoObs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-carmel-100 hover:bg-carmel-200/80 text-carmel-900 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {salvandoObs ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-gold-700" />
                    <span>Salvar anotações</span>
                  </>
                )}
              </button>
            </div>

            <textarea
              id="drawer-obs-internas"
              rows={3}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Registre pendências de documento, preferência de horário ou observações da secretaria..."
              className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 resize-none"
            />
          </section>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-white border-t border-carmel-200 shrink-0 space-y-3">
          {grupoStatus === 'PENDENTE' ? (
            confirmandoRecusa ? (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-red-900">
                  <strong className="block font-bold">Confirmar recusa/arquivamento?</strong>
                  <span>A pré-matrícula de {nome} será movida para Recusados.</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmandoRecusa(false)}
                    disabled={processandoAcao}
                    className="px-3 py-2 rounded-lg bg-white hover:bg-carmel-50 text-carmel-800 border border-carmel-200 text-xs font-semibold"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmarRecusa}
                    disabled={processandoAcao}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {processandoAcao ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ArchiveX className="w-3.5 h-3.5" />
                    )}
                    <span>Sim, arquivar</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="drawer-turma-select"
                    className="block text-xs font-semibold text-carmel-800 mb-1.5 flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-gold-700" />
                    <span>Selecionar Turma para Alocação</span>
                  </label>
                  <select
                    id="drawer-turma-select"
                    value={turmaSelecionadaId}
                    onChange={(e) =>
                      setTurmaSelecionadaId(e.target.value ? Number(e.target.value) : '')
                    }
                    className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
                  >
                    <option value="">Escolha a turma pastoral de destino...</option>
                    {turmas.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nomeTurma} (Ano {t.anoLetivo})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmandoRecusa(true)}
                    disabled={processandoAcao}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white hover:bg-red-50 text-carmel-700 hover:text-red-800 border border-carmel-200 hover:border-red-200 text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    <ArchiveX className="w-4 h-4" />
                    <span>Recusar / Arquivar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAprovarClick}
                    disabled={processandoAcao}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
                  >
                    {processandoAcao ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Alocando...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-gold-300" />
                        <span>Aprovar e Alocar em Turma</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          ) : grupoStatus === 'ALOCADO' ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-900">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Catequizando aprovado e alocado</div>
                  <div className="text-emerald-800 mt-0.5">
                    {inscrito.nomeTurmaAlocada
                      ? `Turma: ${inscrito.nomeTurmaAlocada}`
                      : 'Matrícula confirmada na paróquia.'}
                    {inscrito.matriculaCatequizando
                      ? ` • Matrícula #${inscrito.matriculaCatequizando}`
                      : ''}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
              <span>Esta pré-matrícula foi recusada/arquivada.</span>
              <button
                type="button"
                onClick={handleReabrirClick}
                disabled={processandoAcao}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-carmel-50 text-carmel-800 border border-carmel-200 font-semibold transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reabrir para Pendente</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      <ComprovanteViewerModal
        isOpen={viewerState.open}
        onClose={() => setViewerState((prev) => ({ ...prev, open: false }))}
        url={viewerState.url}
        titulo={viewerState.titulo}
        nomeInscrito={nome}
        forcarPdf={viewerState.forcarPdf}
      />
    </>,
    document.body
  );
};
