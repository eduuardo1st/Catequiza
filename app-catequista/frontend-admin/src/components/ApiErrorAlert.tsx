import React, { useState } from 'react';
import axios from 'axios';
import { API_BASE_URL, extrairMensagem503, MENSAGEM_SERVICO_INICIANDO } from '../lib/api';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Lock,
  RefreshCw,
  Server,
  WifiOff,
} from 'lucide-react';

export interface ApiErrorInfo {
  title: string;
  category: 'auth' | 'database' | 'network' | 'server' | 'unknown';
  description: string;
  cause: string;
  solution: string;
  status?: number;
  url?: string;
  method?: string;
  serverMessage?: string;
  raw?: any;
}

export function parseApiError(
  err: any,
  fallbackMessage = 'Ocorreu um erro ao processar a solicitação.'
): ApiErrorInfo {
  if (!err) {
    return {
      title: 'Não foi possível concluir a ação',
      category: 'unknown',
      description: fallbackMessage,
      cause: 'Não foi possível identificar a causa do problema.',
      solution: 'Tente recarregar a página.',
    };
  }

  const status = err.response?.status;
  const method = err.config?.method?.toUpperCase() || 'GET';
  const baseURL = err.config?.baseURL || API_BASE_URL;
  const url = err.config?.url ? `${baseURL}${err.config.url}` : baseURL;
  const serverMessage =
    err.response?.data?.message ||
    err.response?.data?.erro ||
    err.response?.data?.error ||
    (typeof err.response?.data === 'string' ? err.response.data : undefined);

  if (status === 401 || status === 403) {
    return {
      title: 'Sessão expirada ou acesso não autorizado',
      category: 'auth',
      description: 'Sua sessão pode ter expirado ou esta ação requer autenticação válida.',
      cause: 'As credenciais de acesso não foram aceitas pelo servidor.',
      solution: 'Entre novamente com seu e-mail e senha institucionais.',
      status,
      url,
      method,
      serverMessage,
      raw: err.response?.data,
    };
  }

  if (status >= 500 && status < 600) {
    if (status === 503) {
      return {
        title: 'Sistema iniciando',
        category: 'server',
        description: extrairMensagem503(err.response?.data),
        cause: 'O servidor ou o banco de dados estava em hibernação após um período sem uso.',
        solution: 'Aguarde alguns segundos e clique em "Tentar Novamente".',
        status,
        url,
        method,
        serverMessage,
        raw: err.response?.data,
      };
    }

    if (status === 502 || status === 504) {
      return {
        title: 'Servidor temporariamente indisponível',
        category: 'server',
        description: MENSAGEM_SERVICO_INICIANDO,
        cause: 'Instâncias em hibernação podem levar alguns segundos para ficar disponíveis.',
        solution: 'Aguarde alguns segundos e clique em "Tentar Novamente".',
        status,
        url,
        method,
        serverMessage,
        raw: err.response?.data,
      };
    }

    return {
      title: 'Falha interna ao processar a solicitação',
      category: 'database',
      description: serverMessage || 'O servidor encontrou uma falha ao executar esta operação.',
      cause: 'Houve um imprevisto ao consultar ou salvar os dados.',
      solution: 'Tente novamente em instantes ou verifique a conexão.',
      status,
      url,
      method,
      serverMessage,
      raw: err.response?.data,
    };
  }

  if (status === 404) {
    return {
      title: 'Registro ou serviço não encontrado',
      category: 'server',
      description: serverMessage || 'O recurso solicitado não foi localizado no servidor.',
      cause: 'O item pode ter sido removido ou o serviço atualizado recentemente.',
      solution: 'Atualize a página para sincronizar os dados mais recentes.',
      status,
      url,
      method,
      serverMessage,
      raw: err.response?.data,
    };
  }

  if (status === 409) {
    return {
      title: 'Conflito de dados encontrado',
      category: 'unknown',
      description: serverMessage || 'Já existe um registro igual ou vínculo impedindo esta ação.',
      cause: 'A operação violou uma regra de unicidade ou integridade do cadastro.',
      solution: 'Revise os dados informados antes de tentar novamente.',
      status,
      url,
      method,
      serverMessage,
      raw: err.response?.data,
    };
  }

  if (err.request && !err.response) {
    return {
      title: 'Sem resposta do servidor',
      category: 'network',
      description: 'Não foi possível estabelecer comunicação com o serviço da paróquia.',
      cause: 'Verifique sua conexão com a internet ou aguarde o servidor iniciar.',
      solution: 'Aguarde alguns instantes e clique em "Tentar Novamente".',
      status: 0,
      url,
      method,
      raw: { message: err.message, code: err.code },
    };
  }

  return {
    title: 'Atenção aos dados informados',
    category: 'unknown',
    description: serverMessage || fallbackMessage,
    cause: 'Não foi possível concluir a solicitação com os dados atuais.',
    solution: 'Verifique os campos preenchidos e tente novamente.',
    status,
    url,
    method,
    serverMessage,
    raw: err.response?.data || err.message,
  };
}

interface ApiErrorAlertProps {
  error: any;
  onRetry?: () => void;
  className?: string;
}

export const ApiErrorAlert: React.FC<ApiErrorAlertProps> = ({ error, onRetry, className = '' }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [healthResult, setHealthResult] = useState<{
    tested: boolean;
    online: boolean;
    dbConnected: boolean;
    product?: string;
    version?: string;
    error?: string;
  } | null>(null);

  if (!error) return null;

  const isSimpleMessage = typeof error === 'string';
  const info: ApiErrorInfo = isSimpleMessage
    ? {
        title: 'Atenção',
        category: 'unknown',
        description: error,
        cause: '',
        solution: '',
      }
    : parseApiError(error);

  const checkDatabaseHealth = async () => {
    setIsCheckingHealth(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/health`, { timeout: 30000 });
      const data = response.data;
      setHealthResult({
        tested: true,
        online: data.status === 'UP',
        dbConnected: Boolean(data.database?.connected),
        product: data.database?.product,
        version: data.database?.version,
      });
    } catch (err: any) {
      setHealthResult({
        tested: true,
        online: false,
        dbConnected: false,
        error:
          err.response?.data?.database?.error ||
          err.response?.data?.message ||
          'O servidor não respondeu ao teste de disponibilidade.',
      });
    } finally {
      setIsCheckingHealth(false);
    }
  };

  if (isSimpleMessage) {
    return (
      <div
        role="alert"
        className={`rounded-xl border border-red-200 bg-red-50/90 p-3.5 text-xs text-red-900 flex items-start gap-2.5 animate-fadeIn ${className}`}
      >
        <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
        <span className="leading-relaxed font-medium">{info.description}</span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`rounded-xl border border-red-200 bg-red-50/90 p-4 text-xs text-red-900 shadow-sm animate-fadeIn ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-red-100 text-red-700 shrink-0 mt-0.5">
            {info.category === 'auth' && <Lock className="w-4 h-4 text-amber-700" />}
            {info.category === 'database' && <Database className="w-4 h-4 text-red-700" />}
            {info.category === 'network' && <WifiOff className="w-4 h-4 text-amber-700" />}
            {info.category === 'server' && <Server className="w-4 h-4 text-red-700" />}
            {info.category === 'unknown' && <AlertCircle className="w-4 h-4 text-red-700" />}
          </div>

          <div className="space-y-1">
            <h4 className="font-bold text-red-950 text-sm tracking-tight">{info.title}</h4>
            <p className="text-red-900 leading-relaxed">{info.description}</p>
            {info.solution && (
              <p className="text-red-800/90">
                <strong className="text-red-950">Sugestão:</strong> {info.solution}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-start mt-2 sm:mt-0">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold text-xs transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tentar Novamente</span>
            </button>
          )}

          {(info.category === 'network' ||
            info.category === 'server' ||
            info.category === 'database') && (
            <button
              type="button"
              onClick={checkDatabaseHealth}
              disabled={isCheckingHealth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-carmel-50 text-carmel-800 font-semibold text-xs transition-colors border border-carmel-200 disabled:opacity-50"
            >
              {isCheckingHealth ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-gold-700" />
              ) : (
                <Database className="w-3.5 h-3.5 text-gold-700" />
              )}
              <span>Testar Conexão</span>
            </button>
          )}
        </div>
      </div>

      {healthResult && (
        <div
          className={`mt-3 p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
            healthResult.online && healthResult.dbConnected
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {healthResult.online && healthResult.dbConnected ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          )}

          <div className="space-y-0.5">
            <p className="font-semibold">
              {healthResult.online && healthResult.dbConnected
                ? 'Serviço e banco de dados estão online.'
                : 'Não foi possível confirmar a disponibilidade do serviço.'}
            </p>
            <p className="opacity-90">
              {healthResult.online && healthResult.dbConnected
                ? 'Você já pode tentar novamente.'
                : healthResult.error}
            </p>
          </div>
        </div>
      )}

      <div className="mt-3 pt-2.5 border-t border-red-200/80 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-red-800 hover:text-red-950 transition-colors"
        >
          {showDetails ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
          <span>{showDetails ? 'Ocultar detalhes técnicos' : 'Ver detalhes técnicos'}</span>
        </button>
      </div>

      {showDetails && (
        <div className="mt-2.5 p-3 rounded-lg bg-white border border-red-200 font-mono text-[11px] text-carmel-800 space-y-1.5 overflow-x-auto">
          {info.method && info.url && (
            <div>
              <span className="text-carmel-500">Endpoint: </span>
              <span className="text-gold-700 font-semibold">{info.method}</span> {info.url}
            </div>
          )}
          {info.status !== undefined && info.status > 0 && (
            <div>
              <span className="text-carmel-500">Status: </span>
              <span className="text-red-700 font-semibold">{info.status}</span>
            </div>
          )}
          {info.serverMessage && (
            <div>
              <span className="text-carmel-500">Retorno: </span>
              <span className="text-amber-800">{info.serverMessage}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
