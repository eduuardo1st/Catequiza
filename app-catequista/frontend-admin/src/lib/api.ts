import axios, { InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://catequiza-backend-dev.onrender.com';

export const GET_RETRY_DELAY_MS = 1500;

export const MENSAGEM_SERVICO_INICIANDO =
  'O sistema está iniciando após um período de inatividade. Aguarde alguns segundos e tente novamente.';

export interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
  _skipRetry?: boolean;
}

export function deveTentarNovamenteGet(error: any): boolean {
  if (!error || !error.config) {
    return false;
  }
  const config = error.config as RetryableRequestConfig;
  const metodo = (config.method || 'get').toLowerCase();
  if (metodo !== 'get' || config._retried || config._skipRetry) {
    return false;
  }
  if (error.code === 'ERR_CANCELED') {
    return false;
  }
  const status = error.response?.status;
  if (status === 503) {
    return true;
  }
  return !error.response && Boolean(error.request);
}

export function extrairMensagem503(data: any): string {
  if (data && typeof data === 'object') {
    const candidato = data.message || data.erro;
    if (typeof candidato === 'string' && candidato.trim() && !candidato.trim().startsWith('<')) {
      return candidato.trim();
    }
  }
  return MENSAGEM_SERVICO_INICIANDO;
}

export function normalizarErro503(error: any): any {
  if (error?.response?.status === 503) {
    const mensagem = extrairMensagem503(error.response.data);
    error.response.data = {
      ...(error.response.data && typeof error.response.data === 'object'
        ? error.response.data
        : {}),
      erro: 'Serviço temporariamente indisponível',
      message: mensagem,
    };
  }
  return error;
}

function aguardar(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function aquecerServidor(): void {
  axios.get(`${API_BASE_URL}/health`, { timeout: 30000 }).catch(() => undefined);
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('catequiza_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (deveTentarNovamenteGet(error)) {
      const config = error.config as RetryableRequestConfig;
      config._retried = true;
      await aguardar(GET_RETRY_DELAY_MS);
      return api.request(config);
    }

    if (error.response && error.response.status === 401) {
      localStorage.removeItem('catequiza_token');
      localStorage.removeItem('catequiza_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    if (error.response && error.response.status === 503) {
      normalizarErro503(error);
    }

    return Promise.reject(error);
  }
);
