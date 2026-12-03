import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  calcularIdade,
  formatarDataBR,
  formatarDataHoraBR,
  gerarLinkWhatsApp,
  isImagemUrl,
  isPdfUrl,
  normalizarStatusGrupo,
  obterNomeInscrito,
  possuiComprovante,
} from './filaHelpers';
import { FilaEsperaItem } from '../types/filaEspera';

afterEach(() => {
  vi.useRealTimers();
});

describe('filaHelpers', () => {
  it('calcula idade considerando aniversário já ocorrido e ainda não ocorrido no ano', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00'));

    expect(calcularIdade('2015-03-10')).toBe(11);
    expect(calcularIdade('2015-06-15')).toBe(11);
    expect(calcularIdade('2015-06-16')).toBe(10);
    expect(calcularIdade('2015-11-20')).toBe(10);
    expect(calcularIdade(null)).toBeNull();
    expect(calcularIdade('data-invalida')).toBeNull();
  });

  it('sanitiza telefone e gera link válido do WhatsApp com DDI 55 sem duplicar', () => {
    expect(gerarLinkWhatsApp('(61) 99999-1234')).toBe('https://wa.me/5561999991234');
    expect(gerarLinkWhatsApp('+55 (61) 98888-7766')).toBe('https://wa.me/5561988887766');
    expect(gerarLinkWhatsApp('1234')).toBeNull();
    expect(gerarLinkWhatsApp('')).toBeNull();
    expect(gerarLinkWhatsApp(null)).toBeNull();
  });

  it('formata datas e data/hora em padrão brasileiro', () => {
    expect(formatarDataBR('2026-10-05')).toBe('05/10/2026');
    expect(formatarDataBR(null)).toBe('Não informado');
    expect(formatarDataHoraBR('2026-10-05T14:35:00')).toBe('05/10/2026 às 14:35');
    expect(formatarDataHoraBR(null, '2026-10-05')).toBe('05/10/2026');
    expect(formatarDataHoraBR(null, null)).toBe('—');
  });

  it('normaliza grupos de status da fila de espera', () => {
    expect(normalizarStatusGrupo('PENDENTE')).toBe('PENDENTE');
    expect(normalizarStatusGrupo('ALOCADO')).toBe('ALOCADO');
    expect(normalizarStatusGrupo('MATRICULADO')).toBe('ALOCADO');
    expect(normalizarStatusGrupo('REJEITADO')).toBe('REJEITADO');
    expect(normalizarStatusGrupo('CANCELADO')).toBe('REJEITADO');
    expect(normalizarStatusGrupo(null)).toBe('PENDENTE');
  });

  it('detecta comprovantes PDF e imagem e resolve nome do inscrito', () => {
    expect(isPdfUrl('https://storage.tally.so/certidao.pdf?token=123')).toBe(true);
    expect(isImagemUrl('https://storage.tally.so/certidao.pdf')).toBe(false);
    expect(isImagemUrl('https://storage.tally.so/foto.jpg?sig=abc')).toBe(true);
    expect(isImagemUrl('https://storage.tally.so/foto.png')).toBe(true);

    const itemBase: FilaEsperaItem = {
      id: 7,
      nomeCompleto: 'Maria Clara',
      status: 'PENDENTE',
      batizado: true,
      primeiraComunhao: false,
      urlCertidaoBatismo: 'https://storage.tally.so/batismo.jpg',
    };
    expect(obterNomeInscrito(itemBase)).toBe('Maria Clara');
    expect(possuiComprovante(itemBase)).toBe(true);
    expect(
      possuiComprovante({ id: 8, status: 'PENDENTE', batizado: false, primeiraComunhao: false })
    ).toBe(false);
  });
});
