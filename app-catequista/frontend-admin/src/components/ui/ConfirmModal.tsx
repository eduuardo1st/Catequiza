import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2, Trash2, X, CheckCircle2 } from 'lucide-react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock';

export type ConfirmModalVariant = 'danger' | 'warning' | 'primary';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  description: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  isProcessing?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  subtitle,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  variant = 'danger',
  isProcessing = false,
  onClose,
  onConfirm,
}) => {
  useBodyScrollLock(isOpen);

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

  if (!isOpen) return null;

  const iconStyles =
    variant === 'danger'
      ? 'bg-red-50 border-red-200 text-red-700'
      : variant === 'warning'
        ? 'bg-amber-50 border-amber-200 text-amber-800'
        : 'bg-carmel-100 border-carmel-200 text-carmel-800';

  const confirmStyles =
    variant === 'danger'
      ? 'bg-red-700 hover:bg-red-800 text-white'
      : variant === 'warning'
        ? 'bg-amber-700 hover:bg-amber-800 text-white'
        : 'bg-carmel-800 hover:bg-carmel-700 text-carmel-50';

  return createPortal(
    <div
      className="fixed inset-0 z-[85] m-0 h-[100dvh] flex items-center justify-center p-4 bg-carmel-950/65 backdrop-blur-[2px] animate-fadeIn"
      onClick={() => !isProcessing && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="relative w-full max-w-md bg-white border border-carmel-200 rounded-2xl p-6 shadow-modal space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconStyles}`}
            >
              {variant === 'danger' ? (
                <Trash2 className="w-5 h-5" />
              ) : variant === 'warning' ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="font-heading text-xl text-carmel-950 leading-tight">{title}</h2>
              {subtitle && <p className="text-xs text-carmel-600 mt-0.5">{subtitle}</p>}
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

        <div className="text-sm text-carmel-700 leading-relaxed space-y-2.5">{description}</div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-carmel-200">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-semibold text-carmel-700 hover:text-carmel-950 hover:bg-carmel-100 rounded-lg transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isProcessing}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-xs transition-colors shadow-sm disabled:opacity-50 ${confirmStyles}`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processando...</span>
              </>
            ) : (
              <span>{confirmLabel}</span>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
