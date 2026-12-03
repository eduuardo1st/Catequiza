import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { matriculaService } from '../services/matriculaService';
import { MatriculaComDetalhes } from '../types/matricula';
import { DadosDetalhamentoCatequizando } from '../../catequizandos/types/catequizando';
import { DadosDetalhamentoTurma } from '../../turmas/types/turma';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import { useBodyScrollLock } from '../../../hooks/useBodyScrollLock';
import {
  X,
  UserPlus,
  GraduationCap,
  CheckCircle2,
  Loader2,
  Save,
  Search,
  AlertTriangle,
} from 'lucide-react';

interface NovaMatriculaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  catequizandos: DadosDetalhamentoCatequizando[];
  turmas: DadosDetalhamentoTurma[];
  matriculasExistentes: MatriculaComDetalhes[];
}

export const NovaMatriculaModal: React.FC<NovaMatriculaModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  catequizandos,
  turmas,
  matriculasExistentes,
}) => {
  const [buscaAluno, setBuscaAluno] = useState('');
  const [matriculaCatequizando, setMatriculaCatequizando] = useState<number | ''>('');
  const [idTurma, setIdTurma] = useState<number | ''>('');
  const [statusMatricula, setStatusMatricula] = useState<string>('ATIVA');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [erro, setErro] = useState<any>(null);

  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setErro(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const catequizandosFiltrados = useMemo(() => {
    const termo = buscaAluno.trim().toLowerCase();
    if (!termo) return catequizandos;
    return catequizandos.filter(
      (c) =>
        c.nome.toLowerCase().includes(termo) ||
        c.matricula.toString().includes(termo) ||
        (c.cpf && c.cpf.includes(termo))
    );
  }, [catequizandos, buscaAluno]);

  const jaAtivoNaTurma = useMemo(() => {
    if (!matriculaCatequizando || !idTurma) return false;
    return matriculasExistentes.some(
      (m) =>
        m.matriculaCatequizando === Number(matriculaCatequizando) &&
        m.idTurma === Number(idTurma) &&
        m.statusMatricula === 'ATIVA'
    );
  }, [matriculasExistentes, matriculaCatequizando, idTurma]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!matriculaCatequizando) {
      setErro('Selecione o catequizando que será matriculado.');
      return;
    }

    if (!idTurma) {
      setErro('Selecione a turma pastoral de destino.');
      return;
    }

    if (jaAtivoNaTurma && statusMatricula === 'ATIVA') {
      setErro('Este catequizando já possui matrícula ativa nesta turma.');
      return;
    }

    setIsSubmitting(true);
    try {
      await matriculaService.cadastrar({
        matriculaCatequizando: Number(matriculaCatequizando),
        idTurma: Number(idTurma),
        statusMatricula,
      });
      setBuscaAluno('');
      setMatriculaCatequizando('');
      setIdTurma('');
      setStatusMatricula('ATIVA');
      onSuccess();
      onClose();
    } catch (err: any) {
      setErro(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] m-0 h-[100dvh] flex items-center justify-center p-4 bg-carmel-950/60 backdrop-blur-[2px] animate-fadeIn"
      onClick={() => !isSubmitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Nova Matrícula Pastoral"
    >
      <div
        className="relative w-full max-w-lg max-h-[90dvh] bg-white border border-carmel-200 rounded-2xl shadow-modal flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-carmel-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-carmel-100 text-carmel-800 border border-carmel-200 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl text-carmel-950 font-heading">Nova Matrícula Pastoral</h2>
              <p className="text-xs text-carmel-600">
                Vincule um catequizando a uma turma paroquial
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 text-carmel-500 hover:text-carmel-950 rounded-lg hover:bg-carmel-100 transition-colors disabled:opacity-40"
            aria-label="Fechar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {erro && <ApiErrorAlert error={erro} />}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-carmel-800">Catequizando *</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-carmel-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={buscaAluno}
                onChange={(e) => setBuscaAluno(e.target.value)}
                placeholder="Filtrar lista por nome ou matrícula..."
                className="w-full pl-8 pr-3 py-2 bg-carmel-50/60 border border-carmel-200 rounded-lg text-xs text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
              />
            </div>
            <select
              value={matriculaCatequizando}
              onChange={(e) =>
                setMatriculaCatequizando(e.target.value ? Number(e.target.value) : '')
              }
              className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
              required
            >
              <option value="">
                {catequizandosFiltrados.length === 0
                  ? 'Nenhum catequizando encontrado na busca'
                  : 'Selecione o catequizando...'}
              </option>
              {catequizandosFiltrados.map((c) => (
                <option key={c.matricula} value={c.matricula}>
                  {c.nome} — Matrícula #{c.matricula}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-carmel-800 mb-1.5 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-gold-700" />
              <span>Turma de Destino *</span>
            </label>
            <select
              value={idTurma}
              onChange={(e) => setIdTurma(e.target.value ? Number(e.target.value) : '')}
              className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
              required
            >
              <option value="">Selecione a turma...</option>
              {turmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nomeTurma} ({t.anoLetivo})
                </option>
              ))}
            </select>
          </div>

          {jaAtivoNaTurma && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Este catequizando já possui uma matrícula <strong>Ativa</strong> nesta turma.
                Escolha outra turma ou gerencie o vínculo existente na lista.
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-carmel-800 mb-1.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-700" />
              <span>Situação Inicial *</span>
            </label>
            <select
              value={statusMatricula}
              onChange={(e) => setStatusMatricula(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
              required
            >
              <option value="ATIVA">Ativa — Participando dos encontros</option>
              <option value="TRANCADA">Trancada — Afastamento temporário</option>
              <option value="CONCLUIDA">Concluída — Ciclo pastoral finalizado</option>
              <option value="TRANSFERIDA">Transferida — Outra turma ou paróquia</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-carmel-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-carmel-700 hover:text-carmel-950 rounded-lg hover:bg-carmel-100 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (jaAtivoNaTurma && statusMatricula === 'ATIVA')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Matriculando...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Confirmar Matrícula</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
