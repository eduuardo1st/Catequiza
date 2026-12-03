import { FilaEsperaItem, FilaStatusGrupo } from '../types/filaEspera';

export function obterNomeInscrito(item: FilaEsperaItem): string {
  return (
    item.nomeCompleto ||
    item.nomeCatequizando ||
    (item.matriculaCatequizando
      ? `Catequizando #${item.matriculaCatequizando}`
      : `Inscrição #${item.id}`)
  );
}

export function obterTelefoneInscrito(item: FilaEsperaItem): string | null {
  return item.telefoneWhatsapp || item.telefoneCatequizando || null;
}

export function normalizarStatusGrupo(status?: string | null): FilaStatusGrupo {
  const s = (status || '').toUpperCase().trim();
  if (s === 'ALOCADO' || s === 'APROVADO' || s === 'MATRICULADO' || s === 'CONCLUIDA') {
    return 'ALOCADO';
  }
  if (s === 'REJEITADO' || s === 'RECUSADO' || s === 'CANCELADO' || s === 'CANCELADA') {
    return 'REJEITADO';
  }
  return 'PENDENTE';
}

export function possuiComprovante(item: FilaEsperaItem): boolean {
  return Boolean(
    (item.urlCertidaoBatismo && item.urlCertidaoBatismo.trim()) ||
    (item.urlComprovanteComunhao && item.urlComprovanteComunhao.trim())
  );
}

export function calcularIdade(dataNascimento?: string | null): number | null {
  if (!dataNascimento) return null;
  const partes = dataNascimento.split('T')[0].split('-');
  if (partes.length !== 3) return null;
  const ano = Number(partes[0]);
  const mes = Number(partes[1]) - 1;
  const dia = Number(partes[2]);
  if (Number.isNaN(ano) || Number.isNaN(mes) || Number.isNaN(dia)) return null;

  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const diffMes = hoje.getMonth() - mes;
  if (diffMes < 0 || (diffMes === 0 && hoje.getDate() < dia)) {
    idade -= 1;
  }
  return idade >= 0 && idade < 130 ? idade : null;
}

export function formatarDataBR(isoDate?: string | null): string {
  if (!isoDate) return 'Não informado';
  const partes = isoDate.split('T')[0].split('-');
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return isoDate;
}

export function formatarDataHoraBR(
  isoDateTime?: string | null,
  fallbackDate?: string | null
): string {
  const origem = isoDateTime || fallbackDate;
  if (!origem) return '—';

  if (origem.includes('T')) {
    const [dataParte, horaParte] = origem.split('T');
    const [ano, mes, dia] = dataParte.split('-');
    const hhmm = horaParte ? horaParte.substring(0, 5) : '';
    if (ano && mes && dia) {
      return hhmm ? `${dia}/${mes}/${ano} às ${hhmm}` : `${dia}/${mes}/${ano}`;
    }
  }

  const partes = origem.split('-');
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return origem;
}

export function obterTimestampFila(item: FilaEsperaItem): number {
  const origem = item.dataEnvioTally || item.criadoEm || item.dataSolicitacao;
  if (!origem) return item.id;
  const parsed = new Date(origem.includes('T') ? origem : `${origem}T00:00:00`).getTime();
  return Number.isNaN(parsed) ? item.id : parsed;
}

export function gerarLinkWhatsApp(telefone?: string | null): string | null {
  if (!telefone) return null;
  const digitos = telefone.replace(/\D/g, '');
  if (digitos.length < 8) return null;
  const numeroComDdi = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`;
  return `https://wa.me/${numeroComDdi}`;
}

export function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  const limpa = url.split('?')[0].toLowerCase();
  return limpa.endsWith('.pdf') || url.toLowerCase().includes('content-type=application/pdf');
}

export function isImagemUrl(url?: string | null): boolean {
  if (!url) return false;
  if (isPdfUrl(url)) return false;
  const limpa = url.split('?')[0].toLowerCase();
  return (
    limpa.endsWith('.jpg') ||
    limpa.endsWith('.jpeg') ||
    limpa.endsWith('.png') ||
    limpa.endsWith('.webp') ||
    limpa.endsWith('.gif') ||
    !limpa.includes('.')
  );
}
