import { describe, expect, it } from 'vitest';
import {
  deveTentarNovamenteGet,
  extrairMensagem503,
  MENSAGEM_SERVICO_INICIANDO,
  normalizarErro503,
} from './api';

describe('resiliência do cliente HTTP (api.ts)', () => {
  it('permite 1 retry automático apenas para GET com 503 ou erro transitório de rede', () => {
    expect(
      deveTentarNovamenteGet({
        config: { method: 'get' },
        response: { status: 503 },
      })
    ).toBe(true);

    expect(
      deveTentarNovamenteGet({
        config: { method: 'GET' },
        request: {},
      })
    ).toBe(true);

    expect(
      deveTentarNovamenteGet({
        config: { method: 'get', _retried: true },
        response: { status: 503 },
      })
    ).toBe(false);

    expect(
      deveTentarNovamenteGet({
        config: { method: 'get', _skipRetry: true },
        response: { status: 503 },
      })
    ).toBe(false);

    expect(
      deveTentarNovamenteGet({
        config: { method: 'get' },
        code: 'ERR_CANCELED',
        request: {},
      })
    ).toBe(false);
  });

  it('nunca faz retry automático em métodos de escrita ou outros status HTTP', () => {
    for (const method of ['post', 'put', 'patch', 'delete']) {
      expect(
        deveTentarNovamenteGet({
          config: { method },
          response: { status: 503 },
        })
      ).toBe(false);

      expect(
        deveTentarNovamenteGet({
          config: { method },
          request: {},
        })
      ).toBe(false);
    }

    for (const status of [400, 401, 403, 404, 409, 500]) {
      expect(
        deveTentarNovamenteGet({
          config: { method: 'get' },
          response: { status },
        })
      ).toBe(false);
    }
  });

  it('normaliza respostas 503 com mensagem amigável em PT-BR', () => {
    expect(extrairMensagem503({ message: 'Banco iniciando, aguarde.' })).toBe(
      'Banco iniciando, aguarde.'
    );
    expect(extrairMensagem503('<html>503 Service Unavailable</html>')).toBe(
      MENSAGEM_SERVICO_INICIANDO
    );
    expect(extrairMensagem503(null)).toBe(MENSAGEM_SERVICO_INICIANDO);

    const erroHtml: { response: { status: number; data: any } } = {
      response: { status: 503, data: '<html>503</html>' },
    };
    normalizarErro503(erroHtml);
    expect(erroHtml.response.data.message).toBe(MENSAGEM_SERVICO_INICIANDO);
  });
});
