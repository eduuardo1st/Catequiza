import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, UserPlus, Loader2, Save } from 'lucide-react';
import { filaEsperaService } from '../services/filaEsperaService';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';

interface NovaSolicitacaoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ESTADOS_CIVIS_PAI = ['Solteiro', 'Casado', 'Separado', 'Divorciado', 'Viúvo'];
const ESTADOS_CIVIS_MAE = ['Solteira', 'Casada', 'Separada', 'Divorciada', 'Viúva'];

export const NovaSolicitacaoModal: React.FC<NovaSolicitacaoModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [cep, setCep] = useState('');
  const [enderecoCompleto, setEnderecoCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [telefoneWhatsapp, setTelefoneWhatsapp] = useState('');
  const [nomePai, setNomePai] = useState('');
  const [estadoCivilPai, setEstadoCivilPai] = useState('');
  const [telefonePai, setTelefonePai] = useState('');
  const [nomeMae, setNomeMae] = useState('');
  const [estadoCivilMae, setEstadoCivilMae] = useState('');
  const [telefoneMae, setTelefoneMae] = useState('');
  const [batizado, setBatizado] = useState(false);
  const [primeiraComunhao, setPrimeiraComunhao] = useState(false);
  const [observacoesInternas, setObservacoesInternas] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [erro, setErro] = useState<any>(null);

  if (!isOpen) return null;

  const limparFormulario = () => {
    setNomeCompleto('');
    setDataNascimento('');
    setCep('');
    setEnderecoCompleto('');
    setEmail('');
    setTelefoneWhatsapp('');
    setNomePai('');
    setEstadoCivilPai('');
    setTelefonePai('');
    setNomeMae('');
    setEstadoCivilMae('');
    setTelefoneMae('');
    setBatizado(false);
    setPrimeiraComunhao(false);
    setObservacoesInternas('');
    setErro(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!nomeCompleto.trim()) {
      setErro('Informe o nome completo do(a) catequizando(a).');
      return;
    }

    setIsSubmitting(true);
    try {
      await filaEsperaService.cadastrar({
        nomeCompleto: nomeCompleto.trim(),
        dataNascimento: dataNascimento || undefined,
        cep: cep.trim() || undefined,
        enderecoCompleto: enderecoCompleto.trim() || undefined,
        email: email.trim() || undefined,
        telefoneWhatsapp: telefoneWhatsapp.trim() || undefined,
        nomePai: nomePai.trim() || undefined,
        estadoCivilPai: estadoCivilPai || undefined,
        telefonePai: telefonePai.trim() || undefined,
        nomeMae: nomeMae.trim() || undefined,
        estadoCivilMae: estadoCivilMae || undefined,
        telefoneMae: telefoneMae.trim() || undefined,
        batizado,
        primeiraComunhao,
        observacoesInternas: observacoesInternas.trim() || undefined,
      });
      limparFormulario();
      onSuccess();
      onClose();
    } catch (err) {
      setErro(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] m-0 h-[100dvh] flex items-center justify-center p-4 bg-carmel-950/60 backdrop-blur-[2px] animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white border border-carmel-200 rounded-2xl shadow-modal flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-carmel-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-carmel-100 text-carmel-800 border border-carmel-200 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl text-carmel-950 font-heading">Nova Pré-Matrícula Manual</h2>
              <p className="text-xs text-carmel-600">
                Cadastre presencialmente um(a) catequizando(a) na fila de espera
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-carmel-500 hover:text-carmel-950 rounded-lg hover:bg-carmel-100 transition-colors"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {erro && <ApiErrorAlert error={erro} />}

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700">
              Dados do(a) Catequizando(a)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-carmel-800 mb-1">
                  Nome completo *
                </label>
                <input
                  type="text"
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  required
                  placeholder="Ex: Maria Clara de Oliveira"
                  className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1">
                  Data de nascimento
                </label>
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={telefoneWhatsapp}
                  onChange={(e) => setTelefoneWhatsapp(e.target.value)}
                  placeholder="(61) 99999-0000"
                  className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contato@email.com"
                  className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1">CEP</label>
                <input
                  type="text"
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  placeholder="72025-050"
                  className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-carmel-800 mb-1">
                  Endereço completo
                </label>
                <input
                  type="text"
                  value={enderecoCompleto}
                  onChange={(e) => setEnderecoCompleto(e.target.value)}
                  placeholder="Quadra, conjunto, número e cidade"
                  className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-carmel-100">
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700">
                Dados do Pai (opcional)
              </h3>
              <input
                type="text"
                value={nomePai}
                onChange={(e) => setNomePai(e.target.value)}
                placeholder="Nome completo do pai"
                className="w-full px-3 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
              />
              <select
                value={estadoCivilPai}
                onChange={(e) => setEstadoCivilPai(e.target.value)}
                className="w-full px-3 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
              >
                <option value="">Estado civil do pai...</option>
                {ESTADOS_CIVIS_PAI.map((ec) => (
                  <option key={ec} value={ec}>
                    {ec}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={telefonePai}
                onChange={(e) => setTelefonePai(e.target.value)}
                placeholder="WhatsApp do pai"
                className="w-full px-3 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 tabular-nums"
              />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700">
                Dados da Mãe (opcional)
              </h3>
              <input
                type="text"
                value={nomeMae}
                onChange={(e) => setNomeMae(e.target.value)}
                placeholder="Nome completo da mãe"
                className="w-full px-3 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
              />
              <select
                value={estadoCivilMae}
                onChange={(e) => setEstadoCivilMae(e.target.value)}
                className="w-full px-3 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500"
              >
                <option value="">Estado civil da mãe...</option>
                {ESTADOS_CIVIS_MAE.map((ec) => (
                  <option key={ec} value={ec}>
                    {ec}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={telefoneMae}
                onChange={(e) => setTelefoneMae(e.target.value)}
                placeholder="WhatsApp da mãe"
                className="w-full px-3 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 tabular-nums"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-carmel-100 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700">
              Sacramentos Recebidos
            </h3>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-carmel-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={batizado}
                  onChange={(e) => setBatizado(e.target.checked)}
                  className="w-4 h-4 rounded border-carmel-300 accent-carmel-800"
                />
                <span>Já é batizado(a)</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-carmel-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={primeiraComunhao}
                  onChange={(e) => setPrimeiraComunhao(e.target.checked)}
                  className="w-4 h-4 rounded border-carmel-300 accent-carmel-800"
                />
                <span>Já fez a 1ª Comunhão</span>
              </label>
            </div>
          </div>

          <div className="pt-2">
            <label className="block text-xs font-semibold text-carmel-800 mb-1">
              Observações iniciais (opcional)
            </label>
            <textarea
              rows={2}
              value={observacoesInternas}
              onChange={(e) => setObservacoesInternas(e.target.value)}
              placeholder="Anotações da secretaria ou preferência de horário..."
              className="w-full px-3.5 py-2 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 resize-none"
            />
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
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 text-carmel-50 font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Registrar Pré-Matrícula</span>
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
