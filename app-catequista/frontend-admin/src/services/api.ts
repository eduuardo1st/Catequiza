import { api as apiClient } from '../lib/api';
import { Turma, Catequizando, Sacramento, AulaHistorico } from '../types';
import { DadosDetalhamentoTurma } from '../features/turmas/types/turma';
import { DadosDetalhamentoMatricula } from '../features/matriculas/types/matricula';
import { DadosDetalhamentoCatequizando } from '../features/catequizandos/types/catequizando';
import { DadosDetalhamentoAula } from '../features/aulas/types/aula';
import { turmaService } from '../features/turmas/services/turmaService';

interface DadosDetalhamentoChamada {
  id?: number;
  idAula: number;
  idTurma?: number;
  matriculaCatequizando: number;
  nomeCatequizando?: string;
  presente: boolean;
}

const LOCAL_CHAMADAS_KEY = 'catequiza_local_chamadas_v1';
const LOCAL_AULAS_ENCERRADAS_KEY = 'catequiza_aulas_encerradas_v1';

const BANNERS_SACRAMENTO: Record<Sacramento, string> = {
  '1ª Eucaristia': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
  Crisma: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=900&q=80',
  Batismo: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
  Perseverança: 'https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=900&q=80',
  Adultos: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80',
};

const SEED_CHAMADAS_POR_PIN_CPF: Record<string, Record<string, boolean>> = {
  EUC091: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': false,
    '666.777.888-99': false,
    '777.888.999-00': true,
    '888.999.000-11': true,
  },
  EUC092: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': false,
    '666.777.888-99': false,
    '777.888.999-00': true,
    '888.999.000-11': true,
  },
  EUC093: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': false,
    '666.777.888-99': true,
    '777.888.999-00': true,
    '888.999.000-11': true,
  },
  EUC101: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': false,
    '666.777.888-99': true,
    '777.888.999-00': true,
    '888.999.000-11': true,
  },
  EUC102: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': true,
    '666.777.888-99': false,
    '777.888.999-00': true,
    '888.999.000-11': true,
  },
  EUC401: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': false,
    '666.777.888-99': true,
    '777.888.999-00': false,
    '888.999.000-11': true,
  },
  EUC105: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': false,
    '666.777.888-99': true,
    '777.888.999-00': false,
    '888.999.000-11': true,
  },
  EUC106: {
    '111.222.333-44': true,
    '222.333.444-55': true,
    '333.444.555-66': true,
    '666.777.888-99': true,
    '777.888.999-00': false,
    '888.999.000-11': true,
  },
  EUC201: {
    '444.555.666-77': true,
    '999.000.111-22': true,
    '012.345.678-90': false,
    '123.789.456-01': true,
  },
  EUC402: {
    '444.555.666-77': true,
    '999.000.111-22': true,
  },
  CRI101: {
    '555.666.777-88': true,
    '234.890.567-12': true,
    '345.901.678-23': false,
    '456.012.789-34': true,
  },
  CRI501: {
    '555.666.777-88': true,
    '234.890.567-12': true,
    '345.901.678-23': true,
  },
  ADU101: {
    '567.123.890-45': true,
    '678.234.901-56': true,
  },
};

function getLocalChamadasOverrides(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(LOCAL_CHAMADAS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function setLocalChamadaOverride(aulaId: number, matricula: number, presente: boolean) {
  try {
    const atual = getLocalChamadasOverrides();
    atual[`${aulaId}_${matricula}`] = presente;
    localStorage.setItem(LOCAL_CHAMADAS_KEY, JSON.stringify(atual));
  } catch {
  }
}

function getAulasEncerradasLocal(): number[] {
  try {
    const raw = localStorage.getItem(LOCAL_AULAS_ENCERRADAS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addAulaEncerradaLocal(aulaId: number) {
  try {
    const atual = getAulasEncerradasLocal();
    if (!atual.includes(aulaId)) {
      localStorage.setItem(LOCAL_AULAS_ENCERRADAS_KEY, JSON.stringify([...atual, aulaId]));
    }
  } catch {
  }
}

function inferirSacramento(nomeTurma: string): Sacramento {
  const n = nomeTurma.toLowerCase();
  if (n.includes('adulto')) return 'Adultos';
  if (n.includes('crisma')) return 'Crisma';
  if (n.includes('batismo')) return 'Batismo';
  if (n.includes('perseveran')) return 'Perseverança';
  return '1ª Eucaristia';
}

function extrairHorario(nomeTurma: string): string {
  const match = nomeTurma.match(/\(([^)]+)\)/);
  if (match && match[1]) {
    const texto = match[1]
      .replace(/^Sáb\s*/i, 'Sábados às ')
      .replace(/^Dom\s*/i, 'Domingos às ')
      .replace(/^Qua\s*/i, 'Quartas às ')
      .replace(/^Qui\s*/i, 'Quintas às ')
      .replace(/^Sex\s*/i, 'Sextas às ');
    return texto;
  }
  return 'Sábados às 09h';
}

function extrairSala(id: number, sacramento: Sacramento): string {
  if (sacramento === 'Adultos') return 'Salão Paroquial';
  if (sacramento === 'Batismo') return 'Auditório Pastoral';
  return `Centro Catequético • Sala 0${((id - 1) % 5) + 1}`;
}

function formatarDataBR(isoDate?: string): string {
  if (!isoDate) return '—';
  const partes = isoDate.split('T')[0].split('-');
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return isoDate;
}

async function carregarChamadasCompletas(
  aulas: DadosDetalhamentoAula[],
  catequizandos: DadosDetalhamentoCatequizando[]
): Promise<DadosDetalhamentoChamada[]> {
  const overrides = getLocalChamadasOverrides();

  try {
    const res = await apiClient.get<DadosDetalhamentoChamada[]>('/chamadas');
    if (Array.isArray(res.data)) {
      const lista = res.data.map((ch) => {
        const key = `${ch.idAula}_${ch.matriculaCatequizando}`;
        return key in overrides ? { ...ch, presente: overrides[key] } : ch;
      });
      Object.entries(overrides).forEach(([key, presente]) => {
        const [idAulaStr, matStr] = key.split('_');
        const idAula = Number(idAulaStr);
        const mat = Number(matStr);
        if (!lista.some((c) => c.idAula === idAula && c.matriculaCatequizando === mat)) {
          lista.push({ idAula, matriculaCatequizando: mat, presente });
        }
      });
      return lista;
    }
  } catch {
  }

  const reconstruidas: DadosDetalhamentoChamada[] = [];
  const alunoPorCpf = new Map<string, DadosDetalhamentoCatequizando>();
  catequizandos.forEach((c) => {
    if (c.cpf) alunoPorCpf.set(c.cpf, c);
  });

  aulas.forEach((aula) => {
    const seedPin = aula.pin ? SEED_CHAMADAS_POR_PIN_CPF[aula.pin] : undefined;
    if (seedPin) {
      Object.entries(seedPin).forEach(([cpf, presenteSeed]) => {
        const aluno = alunoPorCpf.get(cpf);
        if (aluno) {
          const overrideKey = `${aula.id}_${aluno.matricula}`;
          const presente = overrideKey in overrides ? overrides[overrideKey] : presenteSeed;
          reconstruidas.push({
            idAula: aula.id,
            idTurma: aula.idTurma,
            matriculaCatequizando: aluno.matricula,
            nomeCatequizando: aluno.nome,
            presente,
          });
        }
      });
    }
  });

  Object.entries(overrides).forEach(([key, presente]) => {
    const [idAulaStr, matStr] = key.split('_');
    const idAula = Number(idAulaStr);
    const mat = Number(matStr);
    if (!reconstruidas.some((c) => c.idAula === idAula && c.matriculaCatequizando === mat)) {
      reconstruidas.push({ idAula, matriculaCatequizando: mat, presente });
    }
  });

  return reconstruidas;
}

export const api = {
  async getTurmas(): Promise<Turma[]> {
    const [turmasRes, matriculasRes, catequizandosRes, aulasRes, catequistas] =
      await Promise.all([
        apiClient.get<DadosDetalhamentoTurma[]>('/turmas'),
        apiClient
          .get<DadosDetalhamentoMatricula[]>('/matriculas')
          .catch(() => ({ data: [] as DadosDetalhamentoMatricula[] })),
        apiClient
          .get<DadosDetalhamentoCatequizando[]>('/catequizandos')
          .catch(() => ({ data: [] as DadosDetalhamentoCatequizando[] })),
        apiClient
          .get<DadosDetalhamentoAula[]>('/aulas')
          .catch(() => ({ data: [] as DadosDetalhamentoAula[] })),
        turmaService.listarCatequistas(),
      ]);

    const turmasData = turmasRes.data || [];
    const matriculasData = matriculasRes.data || [];
    const catequizandosData = catequizandosRes.data || [];
    const aulasData = aulasRes.data || [];
    const chamadasData = await carregarChamadasCompletas(aulasData, catequizandosData);
    const encerradasLocal = getAulasEncerradasLocal();
    const agora = Date.now();

    return turmasData.map((t) => {
      const sacramento = inferirSacramento(t.nomeTurma);
      const catequistaNome =
        catequistas.find((c) => c.id === t.idCatequista)?.nome || 'Catequista Coordenador';

      const matriculasDaTurma = matriculasData.filter(
        (m) => m.idTurma === t.id && m.statusMatricula !== 'TRANSFERIDA'
      );

      const alunosMatriculados = matriculasDaTurma
        .map((m) => catequizandosData.find((c) => c.matricula === m.matriculaCatequizando))
        .filter((c): c is DadosDetalhamentoCatequizando => Boolean(c));

      const aulasDaTurma = aulasData
        .filter((a) => a.idTurma === t.id)
        .sort((a, b) => {
          const diffData = new Date(b.data).getTime() - new Date(a.data).getTime();
          return diffData !== 0 ? diffData : b.id - a.id;
        });

      const aulaAoVivo = aulasDaTurma.find((a) => {
        if (!a.pin || encerradasLocal.includes(a.id)) return false;
        if (a.status && a.status !== 'AO_VIVO') return false;
        if (!a.horarioExpiracao) return a.status === 'AO_VIVO';
        return new Date(a.horarioExpiracao).getTime() > agora;
      });

      const presencasAulaAtiva = aulaAoVivo
        ? aulaAoVivo.totalPresentes ??
          chamadasData.filter((ch) => ch.idAula === aulaAoVivo.id && ch.presente).length
        : 0;

      const aulasHistorico: AulaHistorico[] = aulasDaTurma
        .filter((aula) => !aulaAoVivo || aula.id !== aulaAoVivo.id)
        .map((aula) => {
          const chamadasDaAula = chamadasData.filter((ch) => ch.idAula === aula.id);

          const presentesIds = new Set(
            chamadasDaAula.filter((ch) => ch.presente).map((ch) => ch.matriculaCatequizando)
          );
          const faltantesExplicitosIds = new Set(
            chamadasDaAula.filter((ch) => !ch.presente).map((ch) => ch.matriculaCatequizando)
          );

          const alunosFaltantes: { matricula: number; nome: string }[] = alunosMatriculados
            .filter(
              (aluno) =>
                faltantesExplicitosIds.has(aluno.matricula) || !presentesIds.has(aluno.matricula)
            )
            .map((aluno) => ({
              matricula: aluno.matricula,
              nome: aluno.nome,
            }));

          chamadasDaAula
            .filter((ch) => !ch.presente)
            .forEach((ch) => {
              if (!alunosFaltantes.some((af) => af.matricula === ch.matriculaCatequizando)) {
                const al = catequizandosData.find((c) => c.matricula === ch.matriculaCatequizando);
                if (al) {
                  alunosFaltantes.push({ matricula: al.matricula, nome: al.nome });
                }
              }
            });

          const totalPresentes = aula.totalPresentes ?? presentesIds.size;
          const totalFaltas = aula.totalAusentes ?? alunosFaltantes.length;
          const totalMatriculados =
            aula.totalMatriculados ?? Math.max(alunosMatriculados.length, totalPresentes + totalFaltas);
          const taxaPresenca =
            aula.taxaPresenca !== undefined
              ? Math.round(aula.taxaPresenca)
              : totalMatriculados > 0
              ? Math.round((totalPresentes / totalMatriculados) * 100)
              : 0;

          return {
            id: aula.id,
            data: formatarDataBR(aula.data),
            dataIso: aula.data,
            tema: aula.descricaoConteudo || 'Encontro Catequético',
            status: 'ENCERRADA',
            totalMatriculados,
            totalPresentes,
            totalFaltas,
            taxaPresenca,
            alunosFaltantes,
          };
        });

      return {
        id: t.id,
        nomeTurma: t.nomeTurma,
        anoLetivo: t.anoLetivo,
        catequistaId: t.idCatequista,
        catequistaNome,
        sacramento,
        horario: extrairHorario(t.nomeTurma),
        sala: extrairSala(t.id, sacramento),
        bannerUrl: BANNERS_SACRAMENTO[sacramento] || BANNERS_SACRAMENTO['1ª Eucaristia'],
        totalAlunos: matriculasDaTurma.length,
        aulaAtiva:
          aulaAoVivo && aulaAoVivo.pin
            ? {
                id: aulaAoVivo.id,
                pin: aulaAoVivo.pin,
                horarioExpiracao: aulaAoVivo.horarioExpiracao || '',
                descricao: aulaAoVivo.descricaoConteudo || '',
                presencasCount: presencasAulaAtiva,
              }
            : null,
        aulasHistorico,
      };
    });
  },

  async getAlunosTurma(turmaId: number): Promise<Catequizando[]> {
    const [matriculasRes, catequizandosRes, aulasRes] = await Promise.all([
      apiClient
        .get<DadosDetalhamentoMatricula[]>('/matriculas')
        .catch(() => ({ data: [] as DadosDetalhamentoMatricula[] })),
      apiClient
        .get<DadosDetalhamentoCatequizando[]>('/catequizandos')
        .catch(() => ({ data: [] as DadosDetalhamentoCatequizando[] })),
      apiClient
        .get<DadosDetalhamentoAula[]>('/aulas')
        .catch(() => ({ data: [] as DadosDetalhamentoAula[] })),
    ]);

    const matriculasData = matriculasRes.data || [];
    const catequizandosData = catequizandosRes.data || [];
    const aulasData = aulasRes.data || [];
    const chamadasData = await carregarChamadasCompletas(aulasData, catequizandosData);

    const matriculasDaTurma = matriculasData.filter(
      (m) => m.idTurma === turmaId && m.statusMatricula !== 'TRANSFERIDA'
    );

    const aulasDaTurma = aulasData
      .filter((a) => a.idTurma === turmaId)
      .sort((a, b) => {
        const diffData = new Date(b.data).getTime() - new Date(a.data).getTime();
        return diffData !== 0 ? diffData : b.id - a.id;
      });

    const aulasIdsDaTurma = new Set(aulasDaTurma.map((a) => a.id));
    const aulaMaisRecenteId = aulasDaTurma[0]?.id;

    return matriculasDaTurma
      .map((mat): Catequizando | null => {
        const aluno = catequizandosData.find((c) => c.matricula === mat.matriculaCatequizando);
        if (!aluno) return null;

        const chamadasDoAlunoNaTurma = chamadasData.filter(
          (ch) => ch.matriculaCatequizando === aluno.matricula && aulasIdsDaTurma.has(ch.idAula)
        );

        const totalPresencas = chamadasDoAlunoNaTurma.filter((ch) => ch.presente).length;
        const totalFaltas = chamadasDoAlunoNaTurma.filter((ch) => !ch.presente).length;

        const chamadaRecente = aulaMaisRecenteId
          ? chamadasDoAlunoNaTurma.find((ch) => ch.idAula === aulaMaisRecenteId)
          : undefined;

        const presenteRecente = Boolean(chamadaRecente?.presente);

        return {
          matricula: aluno.matricula,
          nome: aluno.nome,
          cpf: aluno.cpf || null,
          telefone: aluno.telefone || null,
          email: aluno.email || null,
          dataNascimento: aluno.dataNascimento || null,
          cep: aluno.cep || null,
          enderecoCompleto: aluno.enderecoCompleto || null,
          nomePai: aluno.nomePai || null,
          estadoCivilPai: aluno.estadoCivilPai || null,
          telefonePai: aluno.telefonePai || null,
          nomeMae: aluno.nomeMae || null,
          estadoCivilMae: aluno.estadoCivilMae || null,
          telefoneMae: aluno.telefoneMae || null,
          batizado: Boolean(aluno.batizado),
          urlCertidaoBatismo: aluno.urlCertidaoBatismo || null,
          primeiraComunhao: Boolean(aluno.primeiraComunhao),
          urlComprovanteComunhao: aluno.urlComprovanteComunhao || null,
          statusMatricula:
            mat.statusMatricula === 'TRANCADA' || mat.statusMatricula === 'TRANSFERIDA'
              ? mat.statusMatricula
              : 'ATIVA',
          presencaNaAula: presenteRecente,
          origemPresenca: presenteRecente ? 'PIN' : 'NENHUMA',
          totalPresencas,
          totalFaltas,
          limiteFaltas: 5,
        };
      })
      .filter((item): item is Catequizando => item !== null);
  },

  async iniciarAula(
    turmaId: number,
    descricao: string,
    minutosValidade: number = 60
  ): Promise<Turma> {
    const hojeISO = new Date().toISOString().split('T')[0];

    await apiClient.post<DadosDetalhamentoAula>('/aulas', {
      idTurma: turmaId,
      data: hojeISO,
      descricaoConteudo: descricao.trim() || 'Encontro Catequético',
      minutosValidade,
    });

    const turmasAtualizadas = await this.getTurmas();
    const encontrada = turmasAtualizadas.find((t) => t.id === turmaId);
    if (!encontrada) {
      throw new Error('Turma não encontrada após iniciar aula.');
    }
    return encontrada;
  },

  async encerrarAula(turmaId: number, aulaId?: number): Promise<Turma> {
    if (aulaId) {
      addAulaEncerradaLocal(aulaId);
      await apiClient.put(`/aulas/${aulaId}/encerrar`);
    }

    const turmasAtualizadas = await this.getTurmas();
    const encontrada = turmasAtualizadas.find((t) => t.id === turmaId);
    if (!encontrada) {
      throw new Error('Turma não encontrada ao encerrar aula.');
    }
    return {
      ...encontrada,
      aulaAtiva: null,
    };
  },

  async togglePresenca(
    aulaId: number,
    matricula: number,
    novoPresente: boolean
  ): Promise<boolean> {
    setLocalChamadaOverride(aulaId, matricula, novoPresente);
    await apiClient.post('/chamadas', {
      idAula: aulaId,
      matriculaCatequizando: matricula,
      presente: novoPresente,
    });
    return novoPresente;
  },
};
