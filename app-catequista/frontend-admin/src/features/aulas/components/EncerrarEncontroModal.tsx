import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2, Square, X } from 'lucide-react';
import { AulaComDetalhes } from '../types/aula';
import { formatarDataBR } from '../utils/aulaHelpers';

interface EncerrarEncontroModalProps {
  isOpen: boolean;
  aula: AulaComDetalhes | null;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (aula: AulaComDetalhes) => void;
}

export const EncerrarEncontroModal: React.FC<EncerrarEncontroModalProps> = ({
  isOpen,
  aula,
  isProcessing,
  onClose,
  onConfirm,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isProcessing, onClose]);

  if (!isOpen || !aula) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] m-0 h-[100dvh] flex items-center justify-center p-4 bg-carmel-950/65 backdrop-blur-[2px] animate-fadeIn"
      onClick={() => !isProcessing && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Confirmar encerramento do encontro"
    >
      <div
        className="relative w-full max-w-md bg-white border border-carmel-200 rounded-2xl p-6 shadow-modal space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading text-xl text-carmel-950 leading-tight">
                Encerrar Encontro?
              </h2>
              <p className="text-xs text-carmel-600 mt-0.5">
                {aula.nomeTurma} • {formatarDataBR(aula.data)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-1.5 text-carmel-500 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors disabled:opacity-40"
            aria-label="Fechar confirmação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-carmel-700 leading-relaxed">
          <p>
            Ao confirmar o encerramento, o código PIN temporário será{' '}
            <strong className="text-carmel-950">invalidado permanentemente</strong> e não poderá
            mais ser utilizado no Portal do Aluno.
          </p>
          <div className="p-3.5 rounded-xl bg-carmel-50 border border-carmel-200 text-xs text-carmel-800 space-y-1 tabular-nums">
            <div className="font-semibold text-carmel-950">
              Resumo atual: {aula.totalPresentes} de {aula.totalMatriculados} presentes
            </div>
            <div className="text-carmel-600">
              Os {aula.totalAusentes}{' '}
              {aula.totalAusentes === 1
                ? 'catequizando que ainda não registrou presença constará como falta'
                : 'catequizandos que ainda não registraram presença constarão como falta'}
              . Você poderá ajustar manualmente depois na ficha de frequência.
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-carmel-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-semibold text-carmel-700 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors disabled:opacity-50"
          >
            Manter Aberto
          </button>
          <button
            type="button"
            onClick={() => onConfirm(aula)}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Encerrando...</span>
              </>
            ) : (
              <>
                <Square className="w-3.5 h-3.5" />
                <span>Encerrar Encontro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
