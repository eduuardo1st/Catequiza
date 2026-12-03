import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AulaComDetalhes } from '../types/aula';
import brasaoCarmo from '../../../assets/brasao-carmo.png';
import { X, Copy, Check, Radio, Clock, Smartphone, Square } from 'lucide-react';
import { formatarTempoRestante } from '../utils/aulaHelpers';

interface ProjetarPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  aula: AulaComDetalhes | null;
  onSolicitarEncerrar?: (aula: AulaComDetalhes) => void;
}

export const ProjetarPinModal: React.FC<ProjetarPinModalProps> = ({
  isOpen,
  onClose,
  aula,
  onSolicitarEncerrar,
}) => {
  const [copied, setCopied] = useState(false);
  const [tempoRestante, setTempoRestante] = useState<string>('');
  const [expirado, setExpirado] = useState(false);

  useEffect(() => {
    if (!aula?.horarioExpiracao) {
      setTempoRestante('Sessão ativa');
      setExpirado(false);
      return;
    }

    const atualizarTempo = () => {
      const expira = new Date(aula.horarioExpiracao!).getTime();
      const diff = expira - Date.now();
      if (diff <= 0) {
        setTempoRestante('PIN Expirado');
        setExpirado(true);
      } else {
        setExpirado(false);
        setTempoRestante(`${formatarTempoRestante(aula.horarioExpiracao)} restantes`);
      }
    };

    atualizarTempo();
    const interval = setInterval(atualizarTempo, 1000);
    return () => clearInterval(interval);
  }, [aula?.horarioExpiracao]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !aula || !aula.pin) return null;

  const handleCopy = () => {
    if (!aula.pin) return;
    navigator.clipboard.writeText(aula.pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] m-0 h-[100dvh] flex items-center justify-center p-4 bg-carmel-950/90 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Projeção do PIN da Chamada"
    >
      <div
        className="relative w-full max-w-2xl bg-carmel-900 border border-gold-500/40 rounded-3xl p-6 sm:p-10 shadow-modal text-center space-y-6 text-carmel-50"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-carmel-300 hover:text-white rounded-xl hover:bg-carmel-800 transition-colors"
          title="Fechar projeção"
          aria-label="Fechar projeção"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex flex-col items-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-carmel-50 p-1.5 ring-1 ring-gold-400/60 shadow-sm">
            <img
              src={brasaoCarmo}
              alt="Brasão da Paróquia Nossa Senhora do Carmo"
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </div>
          <div className="text-xs font-medium text-gold-300 tracking-wide">
            Paróquia Nossa Senhora do Carmo • Chamada ao Vivo
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/70 border border-emerald-400/40 text-emerald-200 text-xs font-semibold tracking-wide uppercase">
          <Radio className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
          <span>{expirado ? 'Sessão Encerrada' : 'Sessão de Chamada Aberta'}</span>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-heading text-2xl sm:text-3xl text-carmel-50 tracking-tight">
            {aula.nomeTurma || `Turma #${aula.idTurma}`}
          </h2>
          {aula.descricaoConteudo && (
            <p className="text-sm text-carmel-200 max-w-lg mx-auto">{aula.descricaoConteudo}</p>
          )}
        </div>

        <div className="relative py-8 px-6 bg-carmel-950/75 border-2 border-gold-400/50 rounded-2xl">
          <div className="text-xs uppercase tracking-widest text-gold-300 font-semibold mb-2">
            Código PIN Temporário da Chamada
          </div>

          <div className="font-mono font-bold text-5xl sm:text-7xl tracking-[0.22em] text-gold-200 select-all tabular-nums">
            {aula.pin}
          </div>

          <div className="mt-5 flex items-center justify-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 text-xs font-semibold border border-gold-400/40 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span className="text-emerald-200">PIN Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-gold-300" />
                  <span>Copiar PIN</span>
                </>
              )}
            </button>

            {onSolicitarEncerrar && (
              <button
                type="button"
                onClick={() => onSolicitarEncerrar(aula)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-900/80 hover:bg-red-800 text-red-100 text-xs font-semibold border border-red-400/35 transition-colors"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Encerrar Encontro</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs tabular-nums flex-wrap">
          <span className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-gold-300" />
            <span className="text-carmel-200">Validade do PIN:</span>
            <span className={`font-mono font-bold ${expirado ? 'text-red-300' : 'text-gold-200'}`}>
              {tempoRestante}
            </span>
          </span>
          <span className="text-gold-400/40">•</span>
          <span className="text-gold-200 font-semibold">
            {aula.totalPresentes} / {aula.totalMatriculados} presentes
          </span>
        </div>

        <div className="p-4 rounded-xl bg-carmel-950/55 border border-gold-500/25 flex items-start gap-3 text-left text-xs text-carmel-200">
          <div className="p-2 rounded-lg bg-carmel-800 text-gold-300 shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <p className="font-semibold text-carmel-50">
              Instruções para Catequizandos e Responsáveis:
            </p>
            <p className="text-carmel-200/85 text-xs leading-relaxed">
              Abra o <strong className="text-gold-200">Portal do Aluno</strong> no celular, selecione
              seu nome e digite o código PIN exibido acima para confirmar sua presença.
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
