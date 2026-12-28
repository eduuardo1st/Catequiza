import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ExternalLink,
  Download,
  FileText,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { api } from '../../../lib/api';
import { isPdfUrl } from '../utils/filaHelpers';

interface ComprovanteViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  url: string | null;
  titulo: string;
  nomeInscrito: string;
  forcarPdf?: boolean;
}

export const ComprovanteViewerModal: React.FC<ComprovanteViewerModalProps> = ({
  isOpen,
  onClose,
  url,
  titulo,
  nomeInscrito,
  forcarPdf = false,
}) => {
  const [zoom, setZoom] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erroImagem, setErroImagem] = useState(false);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfEhImagem, setPdfEhImagem] = useState(false);
  const [carregandoPdf, setCarregandoPdf] = useState(false);
  const [erroPdf, setErroPdf] = useState<string | null>(null);
  const [tentativaPdf, setTentativaPdf] = useState(0);

  const exibirComoPdf = Boolean(url && (forcarPdf || isPdfUrl(url)));

  useEffect(() => {
    setZoom(1);
    setCarregando(true);
    setErroImagem(false);
    setTentativaPdf(0);
  }, [url, isOpen]);

  useEffect(() => {
    if (!isOpen || !url || !exibirComoPdf) {
      setPdfBlobUrl(null);
      setPdfEhImagem(false);
      setCarregandoPdf(false);
      setErroPdf(null);
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      setPdfBlobUrl(url);
      setPdfEhImagem(false);
      setCarregandoPdf(false);
      setErroPdf(null);
      return;
    }

    const controller = new AbortController();
    let ativo = true;
    let objectUrlCriada: string | null = null;

    setCarregandoPdf(true);
    setErroPdf(null);
    setPdfBlobUrl(null);
    setPdfEhImagem(false);

    const carregarPdfViaProxy = async () => {
      try {
        const response = await api.get('/comprovantes/visualizar', {
          params: { url },
          responseType: 'blob',
          signal: controller.signal,
        });

        const contentTypeHeader =
          typeof response.headers?.['content-type'] === 'string'
            ? response.headers['content-type']
            : response.data?.type || 'application/pdf';
        const tipoNormalizado = contentTypeHeader.split(';')[0].trim().toLowerCase();
        const retornouImagem = tipoNormalizado.startsWith('image/');
        const blob = new Blob([response.data], {
          type: retornouImagem ? tipoNormalizado : 'application/pdf',
        });

        objectUrlCriada = URL.createObjectURL(blob);
        if (!ativo) {
          URL.revokeObjectURL(objectUrlCriada);
          objectUrlCriada = null;
          return;
        }

        setPdfEhImagem(retornouImagem);
        setPdfBlobUrl(objectUrlCriada);
      } catch (err: any) {
        if (!ativo || err?.code === 'ERR_CANCELED' || controller.signal.aborted) {
          return;
        }
        setErroPdf(
          'Não foi possível carregar a pré-visualização do documento neste momento. Utilize as opções abaixo para abrir em nova aba ou baixar o arquivo.'
        );
      } finally {
        if (ativo) {
          setCarregandoPdf(false);
        }
      }
    };

    carregarPdfViaProxy();

    return () => {
      ativo = false;
      controller.abort();
      if (objectUrlCriada) {
        URL.revokeObjectURL(objectUrlCriada);
      }
    };
  }, [isOpen, url, exibirComoPdf, tentativaPdf]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen || !url) return null;

  const mostrarControlesZoom = (!exibirComoPdf && !erroImagem) || (exibirComoPdf && pdfEhImagem);

  const aumentarZoom = () => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  const diminuirZoom = () => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
  const resetarZoom = () => setZoom(1);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] m-0 h-[100dvh] flex flex-col bg-carmel-950/90 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-carmel-900 border-b border-gold-500/30 text-carmel-50 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <h3 className="font-heading text-lg text-carmel-50 truncate">{titulo}</h3>
          <p className="text-xs text-gold-300 truncate">{nomeInscrito}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {mostrarControlesZoom && (
            <div className="inline-flex items-center gap-1 bg-carmel-950/60 border border-gold-500/25 rounded-lg p-1">
              <button
                type="button"
                onClick={diminuirZoom}
                disabled={zoom <= 0.5}
                className="p-1.5 rounded text-carmel-200 hover:text-white hover:bg-carmel-800 disabled:opacity-40 transition-colors"
                title="Diminuir zoom"
                aria-label="Diminuir zoom"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono text-gold-200 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={aumentarZoom}
                disabled={zoom >= 2.5}
                className="p-1.5 rounded text-carmel-200 hover:text-white hover:bg-carmel-800 disabled:opacity-40 transition-colors"
                title="Aumentar zoom"
                aria-label="Aumentar zoom"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetarZoom}
                className="p-1.5 rounded text-carmel-200 hover:text-white hover:bg-carmel-800 transition-colors"
                title="Ajustar à tela"
                aria-label="Ajustar à tela"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 border border-gold-400/35 text-xs font-semibold transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-gold-300" />
            <span>Abrir em nova aba</span>
          </a>

          <a
            href={url}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gold-600 hover:bg-gold-500 text-carmel-950 text-xs font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-carmel-200 hover:text-white hover:bg-carmel-800 transition-colors"
            title="Fechar visualizador"
            aria-label="Fechar visualizador"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8"
        onClick={onClose}
      >
        <div
          className="relative max-w-full max-h-full flex flex-col items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          {exibirComoPdf ? (
            carregandoPdf ? (
              <div className="w-[92vw] max-w-4xl h-[78vh] bg-white rounded-2xl overflow-hidden border border-carmel-200 shadow-modal flex flex-col items-center justify-center gap-3 p-6 text-carmel-700">
                <Loader2 className="w-7 h-7 animate-spin text-gold-700" />
                <p className="text-sm font-semibold text-carmel-900">Carregando documento PDF...</p>
                <p className="text-xs text-carmel-500">
                  Aguarde enquanto o comprovante é preparado para visualização segura.
                </p>
              </div>
            ) : erroPdf || !pdfBlobUrl ? (
              <div className="bg-white border border-carmel-200 rounded-2xl p-8 max-w-md text-center space-y-4 shadow-modal">
                <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-heading text-lg text-carmel-950">
                    Não foi possível pré-visualizar o PDF
                  </h4>
                  <p className="text-xs text-carmel-600 leading-relaxed">
                    {erroPdf ||
                      'Não foi possível exibir o documento embutido. Você pode abri-lo em uma nova aba ou fazer o download.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setTentativaPdf((atual) => atual + 1)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-carmel-50 hover:bg-carmel-100 text-carmel-900 border border-carmel-200 text-xs font-semibold transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-gold-700" />
                    <span>Tentar novamente</span>
                  </button>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir em nova aba</span>
                  </a>
                  <a
                    href={url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-carmel-100 hover:bg-carmel-200 text-carmel-900 text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar</span>
                  </a>
                </div>
              </div>
            ) : pdfEhImagem ? (
              <div className="relative flex items-center justify-center">
                <img
                  src={pdfBlobUrl}
                  alt={`${titulo} — ${nomeInscrito}`}
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                  className="max-h-[78vh] max-w-[88vw] rounded-xl shadow-modal border border-gold-500/30 bg-white object-contain transition-transform duration-200"
                />
              </div>
            ) : (
              <div className="w-[92vw] max-w-4xl h-[78vh] bg-white rounded-2xl overflow-hidden border border-carmel-200 shadow-modal flex flex-col">
                <div className="px-4 py-2.5 bg-carmel-50 border-b border-carmel-200 flex items-center justify-between gap-3 text-xs text-carmel-700">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-carmel-900">
                    <FileText className="w-4 h-4 text-gold-700" />
                    Visualização de Documento PDF
                  </span>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gold-700 hover:text-carmel-950 font-semibold underline underline-offset-2"
                  >
                    Se o PDF não aparecer abaixo, clique aqui para abrir diretamente
                  </a>
                </div>
                <iframe src={pdfBlobUrl} title={titulo} className="w-full flex-1 bg-carmel-100" />
              </div>
            )
          ) : erroImagem ? (
            <div className="bg-white border border-carmel-200 rounded-2xl p-8 max-w-md text-center space-y-4 shadow-modal">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-heading text-lg text-carmel-950">
                  Não foi possível pré-visualizar a imagem
                </h4>
                <p className="text-xs text-carmel-600 leading-relaxed">
                  O arquivo pode estar em formato PDF ou protegido por política externa. Você pode
                  abri-lo diretamente em uma nova aba ou fazer o download.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-2">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir em nova aba</span>
                </a>
                <a
                  href={url}
                  download
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-carmel-100 hover:bg-carmel-200 text-carmel-900 text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="relative flex items-center justify-center">
              {carregando && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-carmel-100">
                  <Loader2 className="w-7 h-7 animate-spin text-gold-300" />
                  <span className="text-xs font-medium">Carregando comprovante...</span>
                </div>
              )}
              <img
                src={url}
                alt={`${titulo} — ${nomeInscrito}`}
                onLoad={() => setCarregando(false)}
                onError={() => {
                  setCarregando(false);
                  setErroImagem(true);
                }}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
                className={`max-h-[78vh] max-w-[88vw] rounded-xl shadow-modal border border-gold-500/30 bg-white object-contain transition-transform duration-200 ${
                  carregando ? 'opacity-0' : 'opacity-100'
                }`}
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
