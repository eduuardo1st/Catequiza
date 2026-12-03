import { DadosDetalhamentoAula } from '../types/aula';

export function isAulaAoVivo(
  aula: Pick<DadosDetalhamentoAula, 'status' | 'pin' | 'horarioExpiracao'>
): boolean {
  if (!aula.pin || !aula.pin.trim()) {
    return false;
  }
  if (aula.status && aula.status.toUpperCase() !== 'AO_VIVO') {
    return false;
  }
  if (!aula.horarioExpiracao) {
    return aula.status?.toUpperCase() === 'AO_VIVO';
  }
  const expira = new Date(aula.horarioExpiracao).getTime();
  return !Number.isNaN(expira) && expira > Date.now();
}

export function calcularTotalAusentes(totalMatriculados: number, totalPresentes: number): number {
  if (!Number.isFinite(totalMatriculados) || totalMatriculados <= 0) return 0;
  const presentesValidos = Math.max(0, Math.min(totalMatriculados, totalPresentes || 0));
  return Math.max(0, totalMatriculados - presentesValidos);
}

export function calcularTaxaPresenca(totalPresentes: number, totalMatriculados: number): number {
  if (!Number.isFinite(totalMatriculados) || totalMatriculados <= 0) return 0;
  const presentesValidos = Math.max(0, Math.min(totalMatriculados, totalPresentes || 0));
  return Math.round((presentesValidos / totalMatriculados) * 1000) / 10;
}

export function formatarDataBR(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const partes = isoDate.split('T')[0].split('-');
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return isoDate;
}

export function formatarHoraBR(isoDateTime?: string | null): string {
  if (!isoDateTime) return '—';
  const data = new Date(isoDateTime);
  if (Number.isNaN(data.getTime())) return '—';
  const h = String(data.getHours()).padStart(2, '0');
  const m = String(data.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatarDataHoraBR(isoDateTime?: string | null): string {
  if (!isoDateTime) return '—';
  const data = new Date(isoDateTime);
  if (Number.isNaN(data.getTime())) return formatarDataBR(isoDateTime);
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = data.getFullYear();
  const h = String(data.getHours()).padStart(2, '0');
  const m = String(data.getMinutes()).padStart(2, '0');
  return `${dia}/${mes}/${ano} às ${h}:${m}`;
}

export function formatarTempoRestante(horarioExpiracao?: string | null): string {
  if (!horarioExpiracao) return 'Sessão ativa';
  const diff = new Date(horarioExpiracao).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return 'Expirado';
  }
  const horas = Math.floor(diff / (1000 * 60 * 60));
  const minutos = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const segundos = Math.floor((diff % (1000 * 60)) / 1000);
  if (horas > 0) {
    return `${horas}h ${minutos}m ${String(segundos).padStart(2, '0')}s`;
  }
  return `${minutos}m ${String(segundos).padStart(2, '0')}s`;
}

export function gerarLinkWhatsApp(telefone?: string | null): string | null {
  if (!telefone) return null;
  const digitos = telefone.replace(/\D/g, '');
  if (digitos.length < 10) return null;
  const numero = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`;
  return `https://wa.me/${numero}`;
}

export function obterIniciais(nome?: string | null): string {
  if (!nome || !nome.trim()) return 'CT';
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}
