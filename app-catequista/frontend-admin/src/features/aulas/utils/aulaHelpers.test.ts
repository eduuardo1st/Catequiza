import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  calcularTaxaPresenca,
  calcularTotalAusentes,
  formatarDataBR,
  formatarDataHoraBR,
  formatarHoraBR,
  formatarTempoRestante,
  gerarLinkWhatsApp,
  isAulaAoVivo,
  obterIniciais,
} from './aulaHelpers';

afterEach(() => {
  vi.useRealTimers();
});

describe('aulaHelpers', () => {
  it('calcula total de ausentes e taxa de presença corretamente', () => {
    expect(calcularTotalAusentes(20, 16)).toBe(4);
    expect(calcularTotalAusentes(20, 20)).toBe(0);
    expect(calcularTotalAusentes(20, 25)).toBe(0);
    expect(calcularTotalAusentes(0, 0)).toBe(0);

    expect(calcularTaxaPresenca(18, 22)).toBe(81.8);
    expect(calcularTaxaPresenca(10, 10)).toBe(100);
    expect(calcularTaxaPresenca(0, 15)).toBe(0);
    expect(calcularTaxaPresenca(5, 0)).toBe(0);
  });

  it('identifica corretamente se a sessão de chamada está ao vivo ou encerrada', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T10:00:00'));

    expect(
      isAulaAoVivo({
        status: 'AO_VIVO',
        pin: 'AB34CD',
        horarioExpiracao: '2026-10-15T12:00:00',
      })
    ).toBe(true);

    expect(
      isAulaAoVivo({
        status: 'ENCERRADA',
        pin: null,
        horarioExpiracao: '2026-10-15T12:00:00',
      })
    ).toBe(false);

    expect(
      isAulaAoVivo({
        status: 'AO_VIVO',
        pin: 'AB34CD',
        horarioExpiracao: '2026-10-15T09:59:00',
      })
    ).toBe(false);
  });

  it('sanitiza números e gera link de WhatsApp válido', () => {
    expect(gerarLinkWhatsApp('(61) 99123-4567')).toBe('https://wa.me/5561991234567');
    expect(gerarLinkWhatsApp('5561991234567')).toBe('https://wa.me/5561991234567');
    expect(gerarLinkWhatsApp('99123')).toBeNull();
    expect(gerarLinkWhatsApp(null)).toBeNull();
  });

  it('formata datas, horários, tempo restante e iniciais corretamente', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T10:00:00'));

    expect(formatarDataBR('2026-10-15')).toBe('15/10/2026');
    expect(formatarDataBR(null)).toBe('—');
    expect(formatarHoraBR('2026-10-15T09:05:00')).toBe('09:05');
    expect(formatarDataHoraBR('2026-10-15T09:05:00')).toBe('15/10/2026 às 09:05');
    expect(formatarTempoRestante('2026-10-15T11:30:05')).toBe('1h 30m 05s');
    expect(formatarTempoRestante('2026-10-15T09:00:00')).toBe('Expirado');
    expect(obterIniciais('Pedro Henrique Ramos')).toBe('PR');
    expect(obterIniciais('Ana')).toBe('AN');
    expect(obterIniciais('')).toBe('CT');
  });
});
