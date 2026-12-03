import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Trash2, X } from 'lucide-react';
import { AulaComDetalhes } from '../types/aula';
import { formatarDataBR } from '../utils/aulaHelpers';

interface ExcluirEncontroModalProps {
  isOpen: boolean;
  aula: AulaComDetalhes | null;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (aula: AulaComDetalhes) => void;
}

export const ExcluirEncontroModal: React.FC<ExcluirEncontroModalProps> = ({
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
      aria-label="Confirmar exclusão do encontro"
    >
      <div
        className="relative w-full max-w-md bg-white border border-carmel-200 rounded-2xl p-6 shadow-modal space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading text-xl text-carmel-950 leading-tight">
                Excluir Encontro?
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

        <p className="text-sm text-carmel-700 leading-relaxed">
          Esta ação removerá permanentemente o encontro{' '}
          <strong className="text-carmel-950">
            {aula.descricaoConteudo || `#${aula.id}`}
          </strong>{' '}
          e todos os registros de presença vinculados a ele.
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-carmel-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-semibold text-carmel-700 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancelar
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
                <span>Excluindo...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir Permanentemente</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
