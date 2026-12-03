import React from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  tipo: 'success' | 'error';
  mensagem: string;
}

interface ToastNotificationProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ toast, onClose }) => {
  if (!toast) return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-[95] max-w-sm px-4 py-3 rounded-xl shadow-modal border text-sm font-semibold flex items-center gap-2.5 animate-fadeIn ${
        toast.tipo === 'success'
          ? 'bg-carmel-900 text-carmel-50 border-gold-400/50'
          : 'bg-red-800 text-white border-red-400/40'
      }`}
    >
      {toast.tipo === 'success' ? (
        <CheckCircle2 className="w-4 h-4 text-gold-300 shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 text-red-200 shrink-0" />
      )}
      <span>{toast.mensagem}</span>
      <button
        type="button"
        onClick={onClose}
        className="ml-1 p-1 rounded text-carmel-300 hover:text-white transition-colors"
        aria-label="Fechar aviso"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>,
    document.body
  );
};
