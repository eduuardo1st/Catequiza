import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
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
  Edit2,
  ClipboardCheck,
} from 'lucide-react';
import { DadosDetalhamentoCatequizando } from '../types/catequizando';
import { ComprovanteCard } from '../../fila-espera/components/ComprovanteCard';
import { ComprovanteViewerModal } from '../../fila-espera/components/ComprovanteViewerModal';
import {
  calcularIdade,
  formatarDataBR,
  gerarLinkWhatsApp,
} from '../../fila-espera/utils/filaHelpers';
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock';

export interface ResumoFrequenciaCatequizando {
  turmaNome?: string;
  totalPresencas: number;
  totalFaltas: number;
  limiteFaltas?: number;
}

interface CatequizandoDrawerProps {
  catequizando: DadosDetalhamentoCatequizando | null;
  frequencia?: ResumoFrequenciaCatequizando | null;
  onClose: () => void;
}

interface ViewerState {
  open: boolean;
  url: string | null;
  titulo: string;
  forcarPdf: boolean;
}

export const CatequizandoDrawer: React.FC<CatequizandoDrawerProps> = ({
  catequizando,
  frequencia,
  onClose,
}) => {
  const [copiadoKey, setCopiadoKey] = useState<string | null>(null);
  const [viewerState, setViewerState] = useState<ViewerState>({
    open: false,
    url: null,
    titulo: '',
    forcarPdf: false,
  });

  useBodyScrollLock(Boolean(catequizando));

  useEffect(() => {
    setViewerState({ open: false, url: null, titulo: '', forcarPdf: false });
  }, [catequizando?.matricula]);

  useEffect(() => {
    if (!catequizando) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !viewerState.open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catequizando, viewerState.open, onClose]);

  if (!catequizando) return null;

  const idade = calcularIdade(catequizando.dataNascimento);
  const whatsappAluno = gerarLinkWhatsApp(catequizando.telefone);
  const whatsappPai = gerarLinkWhatsApp(catequizando.telefonePai);
  const whatsappMae = gerarLinkWhatsApp(catequizando.telefoneMae);

  const handleCopiar = (texto: string, chave: string) => {
    navigator.clipboard.writeText(texto);
    setCopiadoKey(chave);
    setTimeout(() => setCopiadoKey(null), 2000);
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
        aria-label={`Ficha de ${catequizando.nome}`}
      >
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-carmel-200 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-carmel-100 text-carmel-800 border border-carmel-200 tabular-nums">
                Matrícula #{catequizando.matricula}
              </span>
              {frequencia?.turmaNome && (
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-gold-100 text-gold-800 border border-gold-200 truncate max-w-[260px]">
                  {frequencia.turmaNome}
                </span>
              )}
              {catequizando.batizado && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Batizado(a)
                </span>
              )}
              {catequizando.primeiraComunhao && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                  1ª Comunhão
                </span>
              )}
            </div>

            <h2 className="font-heading text-xl sm:text-2xl text-carmel-950 leading-snug truncate">
              {catequizando.nome}
            </h2>

            <div className="flex items-center gap-3 text-xs text-carmel-600 flex-wrap tabular-nums">
              <span>CPF: {catequizando.cpf || 'Não informado'}</span>
              {idade !== null && (
                <>
                  <span>•</span>
                  <span>{idade} anos</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-carmel-500 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors shrink-0"
            aria-label="Fechar ficha do catequizando"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {frequencia && (
            <section className="bg-white border border-carmel-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Frequência na Turma</span>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                    frequencia.totalFaltas >= (frequencia.limiteFaltas || 5)
                      ? 'bg-red-50 text-red-800 border-red-200'
                      : frequencia.totalFaltas >= 3
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  {frequencia.totalFaltas >= (frequencia.limiteFaltas || 5)
                    ? 'Atenção Pastoral Necessária'
                    : frequencia.totalFaltas >= 3
                      ? 'Em Alerta de Faltas'
                      : 'Frequência Regular'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center tabular-nums">
                <div className="bg-carmel-50 border border-carmel-200 p-3 rounded-xl">
                  <div className="text-[10px] text-carmel-600 uppercase font-semibold">
                    Presenças
                  </div>
                  <div className="font-sans font-bold text-xl text-emerald-700 mt-0.5">
                    {frequencia.totalPresencas}
                  </div>
                </div>
                <div className="bg-carmel-50 border border-carmel-200 p-3 rounded-xl">
                  <div className="text-[10px] text-carmel-600 uppercase font-semibold">Faltas</div>
                  <div className="font-sans font-bold text-xl text-red-700 mt-0.5">
                    {frequencia.totalFaltas}
                  </div>
                </div>
                <div className="bg-carmel-50 border border-carmel-200 p-3 rounded-xl">
                  <div className="text-[10px] text-carmel-600 uppercase font-semibold">Limite</div>
                  <div className="font-sans font-bold text-xl text-carmel-800 mt-0.5">
                    {frequencia.limiteFaltas || 5}
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="bg-white border border-carmel-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
              <User className="w-4 h-4" />
              <span>Dados do(a) Catequizando(a)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-[11px] font-semibold text-carmel-500 uppercase tracking-wide">
                  Data de Nascimento
                </div>
                <div className="mt-1 font-medium text-carmel-950 flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                  {catequizando.dataNascimento ? (
                    <span>
                      {formatarDataBR(catequizando.dataNascimento)}
                      {idade !== null && (
                        <span className="text-carmel-600 font-normal"> ({idade} anos)</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-carmel-500 font-normal">Não informado</span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-carmel-500 uppercase tracking-wide">
                  Telefone / WhatsApp
                </div>
                <div className="mt-1 flex items-center gap-2 flex-wrap tabular-nums">
                  {catequizando.telefone ? (
                    <>
                      <span className="font-medium text-carmel-950 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                        {catequizando.telefone}
                      </span>
                      {whatsappAluno && (
                        <a
                          href={whatsappAluno}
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
                    <span className="text-carmel-500">Não informado</span>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="text-[11px] font-semibold text-carmel-500 uppercase tracking-wide">
                  E-mail
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 flex-wrap">
                  {catequizando.email ? (
                    <>
                      <span className="font-medium text-carmel-950 flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                        {catequizando.email}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopiar(catequizando.email!, 'email')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-carmel-50 hover:bg-carmel-100 text-carmel-700 border border-carmel-200 text-xs font-semibold transition-colors shrink-0"
                      >
                        {copiadoKey === 'email' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-700" />
                            <span className="text-emerald-700">Copiado</span>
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
                    <span className="text-carmel-500">Não informado</span>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="text-[11px] font-semibold text-carmel-500 uppercase tracking-wide">
                  Endereço Completo & CEP
                </div>
                <div className="mt-1 flex items-start gap-1.5 text-carmel-950">
                  <MapPin className="w-3.5 h-3.5 text-gold-700 shrink-0 mt-1" />
                  {catequizando.enderecoCompleto || catequizando.cep ? (
                    <span className="leading-relaxed">
                      {catequizando.enderecoCompleto || 'Endereço não detalhado'}
                      {catequizando.cep && (
                        <span className="ml-2 inline-block px-2 py-0.5 rounded bg-carmel-100 text-carmel-800 border border-carmel-200 font-mono text-xs tabular-nums">
                          CEP {catequizando.cep}
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-carmel-500">Não informado</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
              <Users className="w-4 h-4" />
              <span>Filiação (Pai e Mãe)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-carmel-50/70 border border-carmel-200 space-y-2.5 text-xs">
                <div className="font-bold text-carmel-900 uppercase tracking-wider text-[11px]">
                  Pai
                </div>
                <div>
                  <span className="text-carmel-500 block">Nome completo</span>
                  <span
                    className={
                      catequizando.nomePai
                        ? 'font-semibold text-carmel-950 text-sm'
                        : 'text-carmel-500'
                    }
                  >
                    {catequizando.nomePai || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Estado civil</span>
                  <span
                    className={
                      catequizando.estadoCivilPai
                        ? 'font-medium text-carmel-900'
                        : 'text-carmel-500'
                    }
                  >
                    {catequizando.estadoCivilPai || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Telefone / WhatsApp</span>
                  <div className="mt-0.5 flex items-center gap-2 flex-wrap tabular-nums">
                    <span
                      className={
                        catequizando.telefonePai ? 'font-medium text-carmel-900' : 'text-carmel-500'
                      }
                    >
                      {catequizando.telefonePai || 'Não informado'}
                    </span>
                    {whatsappPai && (
                      <a
                        href={whatsappPai}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-carmel-50/70 border border-carmel-200 space-y-2.5 text-xs">
                <div className="font-bold text-carmel-900 uppercase tracking-wider text-[11px]">
                  Mãe
                </div>
                <div>
                  <span className="text-carmel-500 block">Nome completo</span>
                  <span
                    className={
                      catequizando.nomeMae
                        ? 'font-semibold text-carmel-950 text-sm'
                        : 'text-carmel-500'
                    }
                  >
                    {catequizando.nomeMae || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Estado civil</span>
                  <span
                    className={
                      catequizando.estadoCivilMae
                        ? 'font-medium text-carmel-900'
                        : 'text-carmel-500'
                    }
                  >
                    {catequizando.estadoCivilMae || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-carmel-500 block">Telefone / WhatsApp</span>
                  <div className="mt-0.5 flex items-center gap-2 flex-wrap tabular-nums">
                    <span
                      className={
                        catequizando.telefoneMae ? 'font-medium text-carmel-900' : 'text-carmel-500'
                      }
                    >
                      {catequizando.telefoneMae || 'Não informado'}
                    </span>
                    {whatsappMae && (
                      <a
                        href={whatsappMae}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
              <FileCheck2 className="w-4 h-4" />
              <span>Sacramentos e Comprovantes</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ComprovanteCard
                titulo="Batismo"
                possuiSacramento={Boolean(catequizando.batizado)}
                labelSim="Batizado(a)"
                labelNao="Não batizado(a)"
                urlComprovante={catequizando.urlCertidaoBatismo}
                onAbrirVisualizador={(url, titulo, forcarPdf) =>
                  setViewerState({
                    open: true,
                    url,
                    titulo,
                    forcarPdf,
                  })
                }
              />

              <ComprovanteCard
                titulo="1ª Comunhão"
                possuiSacramento={Boolean(catequizando.primeiraComunhao)}
                labelSim="Já realizou"
                labelNao="Não realizada"
                urlComprovante={catequizando.urlComprovanteComunhao}
                onAbrirVisualizador={(url, titulo, forcarPdf) =>
                  setViewerState({
                    open: true,
                    url,
                    titulo,
                    forcarPdf,
                  })
                }
              />
            </div>
          </section>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-white border-t border-carmel-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-carmel-700 hover:text-carmel-950 hover:bg-carmel-100 transition-colors"
          >
            Fechar Ficha
          </button>

          <Link
            to={`/catequizandos/${catequizando.matricula}/editar`}
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors shadow-sm"
          >
            <Edit2 className="w-3.5 h-3.5 text-gold-300" />
            <span>Editar Cadastro Completo</span>
          </Link>
        </div>
      </aside>

      <ComprovanteViewerModal
        isOpen={viewerState.open}
        onClose={() => setViewerState((prev) => ({ ...prev, open: false }))}
        url={viewerState.url}
        titulo={viewerState.titulo}
        nomeInscrito={catequizando.nome}
        forcarPdf={viewerState.forcarPdf}
      />
    </>,
    document.body
  );
};
