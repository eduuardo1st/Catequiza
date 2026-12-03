import React from 'react';
import { AulaHistorico } from '../types';
import { Calendar, UserX, CheckCircle2, BookOpen, ChevronRight } from 'lucide-react';

interface TurmaHistoricoTabProps {
  aulas: AulaHistorico[];
  turmaNome: string;
  onAbrirFrequencia?: (aula: AulaHistorico) => void;
}

export const TurmaHistoricoTab: React.FC<TurmaHistoricoTabProps> = ({
  aulas,
  turmaNome,
  onAbrirFrequencia,
}) => {
  if (!aulas || aulas.length === 0) {
    return (
      <div className="text-center py-14 bg-carmel-50 border border-carmel-200 rounded-xl p-8 space-y-2.5">
        <div className="w-11 h-11 rounded-xl bg-white border border-carmel-200 text-gold-700 flex items-center justify-center mx-auto">
          <Calendar className="w-5 h-5" />
        </div>
        <h3 className="font-heading text-lg text-carmel-950">
          Nenhum encontro encerrado registrado
        </h3>
        <p className="text-sm text-carmel-600 max-w-md mx-auto">
          À medida que os encontros forem realizados e encerrados, o histórico de temas, taxas de
          presença e faltas aparecerá aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between gap-2 pb-1 flex-wrap">
        <div>
          <h3 className="font-heading text-lg text-carmel-950 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-gold-700" />
            <span>Encontros Encerrados no Ano Letivo</span>
          </h3>
          <p className="text-xs text-carmel-600 mt-0.5">
            Temas ministrados, taxa de presença e acompanhamento pastoral dos ausentes
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-carmel-100 border border-carmel-200 text-xs font-semibold text-carmel-800 tabular-nums">
          {aulas.length} {aulas.length === 1 ? 'encontro' : 'encontros'}
        </span>
      </div>

      <div className="space-y-3">
        {aulas.map((aula) => {
          const teveFaltas = aula.totalFaltas > 0;
          const nomesResumo = aula.alunosFaltantes.slice(0, 3).map((a) => a.nome);
          const restantes = Math.max(0, aula.totalFaltas - nomesResumo.length);
          const previaAusentes =
            nomesResumo.length > 0
              ? `${nomesResumo.join(', ')}${restantes > 0 ? ` +${restantes}` : ''}`
              : '';

          return (
            <article
              key={aula.id}
              className="bg-carmel-50/45 border border-carmel-200 hover:border-gold-400 rounded-xl p-4 sm:p-5 transition-all"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div
                  className={`min-w-0 flex-1 space-y-1.5 ${onAbrirFrequencia ? 'cursor-pointer' : ''}`}
                  onClick={() => onAbrirFrequencia && onAbrirFrequencia(aula)}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white border border-carmel-200 text-carmel-800 font-mono text-xs font-semibold tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-gold-700" />
                      <span>{aula.data}</span>
                    </span>
                    <span className="text-xs text-carmel-500">{turmaNome}</span>
                  </div>

                  <h4 className="font-sans font-bold text-sm sm:text-base text-carmel-950">
                    {aula.tema}
                  </h4>

                  {teveFaltas && previaAusentes ? (
                    <p className="text-xs text-carmel-600 flex items-center gap-1.5 flex-wrap">
                      <UserX className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>
                        <strong className="text-carmel-800">Faltaram:</strong> {previaAusentes}
                      </span>
                    </p>
                  ) : aula.totalMatriculados > 0 ? (
                    <p className="text-xs text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Todos os catequizandos compareceram a este encontro</span>
                    </p>
                  ) : (
                    <p className="text-xs text-carmel-500">Sem matrículas ativas registradas</p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
                  <div className="w-full sm:w-48 space-y-1.5 tabular-nums">
                    <div className="flex items-center justify-between text-xs text-carmel-700">
                      <span>
                        {aula.totalPresentes} / {aula.totalMatriculados} presentes ·{' '}
                        <strong className="text-carmel-950">{aula.taxaPresenca}%</strong>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-carmel-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(0, aula.taxaPresenca))}%` }}
                      />
                    </div>
                    <div>
                      {teveFaltas ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                          <UserX className="w-3 h-3 text-amber-700" />
                          <span>
                            {aula.totalFaltas} {aula.totalFaltas === 1 ? 'falta' : 'faltas'}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          <span>100% presente</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {onAbrirFrequencia && (
                    <button
                      type="button"
                      onClick={() => onAbrirFrequencia(aula)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-carmel-800 text-carmel-800 hover:text-carmel-50 border border-carmel-200 hover:border-carmel-800 text-xs font-semibold transition-colors"
                    >
                      <span>Ver faltas e frequência</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
