import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  Maximize2,
  AlertTriangle,
  Image as ImageIcon,
} from 'lucide-react';
import { isPdfUrl } from '../utils/filaHelpers';

interface ComprovanteCardProps {
  titulo: string;
  possuiSacramento: boolean;
  labelSim: string;
  labelNao: string;
  urlComprovante?: string | null;
  onAbrirVisualizador: (url: string, titulo: string, forcarPdf: boolean) => void;
}

export const ComprovanteCard: React.FC<ComprovanteCardProps> = ({
  titulo,
  possuiSacramento,
  labelSim,
  labelNao,
  urlComprovante,
  onAbrirVisualizador,
}) => {
  const [imgCarregando, setImgCarregando] = useState(true);
  const [imgErro, setImgErro] = useState(false);

  useEffect(() => {
    setImgCarregando(true);
    setImgErro(false);
  }, [urlComprovante]);

  const temUrl = Boolean(urlComprovante && urlComprovante.trim());
  const ehPdf = isPdfUrl(urlComprovante);

  return (
    <div className="bg-carmel-50/70 border border-carmel-200 rounded-xl p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="font-semibold text-sm text-carmel-950">{titulo}</div>
        {possuiSacramento ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
            {labelSim}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-carmel-100 text-carmel-600 border border-carmel-200 shrink-0">
            <XCircle className="w-3 h-3 text-carmel-500" />
            {labelNao}
          </span>
        )}
      </div>

      {!temUrl ? (
        <div className="rounded-lg border border-dashed border-carmel-300 bg-white/70 px-3 py-4 text-center text-xs text-carmel-500">
          {possuiSacramento ? 'Sem comprovante anexado no envio.' : 'Nenhum documento necessário.'}
        </div>
      ) : ehPdf ? (
        <div className="rounded-lg border border-carmel-200 bg-white p-3.5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-carmel-950 truncate">
                Comprovante em PDF
              </div>
              <div className="text-[11px] text-carmel-500">Documento anexado via Tally</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAbrirVisualizador(urlComprovante!, `Comprovante de ${titulo}`, true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5 text-gold-300" />
              <span>Visualizar PDF</span>
            </button>
            <a
              href={urlComprovante!}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-carmel-50 hover:bg-carmel-100 text-carmel-700 border border-carmel-200 transition-colors"
              title="Abrir em nova aba"
              aria-label="Abrir PDF em nova aba"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : imgErro ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              Miniatura indisponível. O anexo pode ser um documento PDF ou exigir abertura direta.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAbrirVisualizador(urlComprovante!, `Comprovante de ${titulo}`, true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-carmel-50 text-carmel-900 border border-carmel-200 text-xs font-semibold transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-gold-700" />
              <span>Tentar abrir</span>
            </button>
            <a
              href={urlComprovante!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Nova aba</span>
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onAbrirVisualizador(urlComprovante!, `Comprovante de ${titulo}`, false)}
            className="group relative w-full h-36 rounded-lg overflow-hidden border border-carmel-200 bg-white block text-left focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            {imgCarregando && (
              <div className="absolute inset-0 bg-carmel-100 animate-pulse flex items-center justify-center">
                <ImageIcon className="w-6 h-6 text-carmel-400" />
              </div>
            )}
            <img
              src={urlComprovante!}
              alt={`Comprovante de ${titulo}`}
              loading="lazy"
              onLoad={() => setImgCarregando(false)}
              onError={() => {
                setImgCarregando(false);
                setImgErro(true);
              }}
              className={`w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200 ${
                imgCarregando ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <div className="absolute inset-0 bg-carmel-950/0 group-hover:bg-carmel-950/35 transition-colors flex items-center justify-center">
              <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-carmel-900/95 text-carmel-50 text-xs font-semibold border border-gold-400/40 shadow-sm">
                <Maximize2 className="w-3.5 h-3.5 text-gold-300" />
                <span>Ampliar comprovante</span>
              </span>
            </div>
          </button>

          <div className="flex items-center justify-between text-[11px] px-0.5">
            <button
              type="button"
              onClick={() =>
                onAbrirVisualizador(urlComprovante!, `Comprovante de ${titulo}`, false)
              }
              className="font-semibold text-carmel-800 hover:text-gold-700 transition-colors"
            >
              Clique na imagem para ampliar
            </button>
            <a
              href={urlComprovante!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-gold-700 hover:text-carmel-950"
            >
              <span>Nova aba</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
