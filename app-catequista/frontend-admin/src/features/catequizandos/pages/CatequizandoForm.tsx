import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { catequizandoService } from '../services/catequizandoService';
import { ApiErrorAlert } from '../../../components/ApiErrorAlert';
import { ToastMessage, ToastNotification } from '../../../components/ui/ToastNotification';
import { ArrowLeft, Save, Loader2, User, Users, FileCheck2, ExternalLink } from 'lucide-react';

const ESTADOS_CIVIS_PAI = ['Solteiro', 'Casado', 'Separado', 'Divorciado', 'Viúvo'];
const ESTADOS_CIVIS_MAE = ['Solteira', 'Casada', 'Separada', 'Divorciada', 'Viúva'];

export const CatequizandoForm: React.FC = () => {
  const { matricula } = useParams<{ matricula: string }>();
  const navigate = useNavigate();
  const isEdicao = Boolean(matricula);

  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [cep, setCep] = useState('');
  const [enderecoCompleto, setEnderecoCompleto] = useState('');

  const [nomePai, setNomePai] = useState('');
  const [estadoCivilPai, setEstadoCivilPai] = useState('');
  const [telefonePai, setTelefonePai] = useState('');

  const [nomeMae, setNomeMae] = useState('');
  const [estadoCivilMae, setEstadoCivilMae] = useState('');
  const [telefoneMae, setTelefoneMae] = useState('');

  const [batizado, setBatizado] = useState(false);
  const [urlCertidaoBatismo, setUrlCertidaoBatismo] = useState('');
  const [primeiraComunhao, setPrimeiraComunhao] = useState(false);
  const [urlComprovanteComunhao, setUrlComprovanteComunhao] = useState('');

  const [isLoadingDados, setIsLoadingDados] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [erro, setErro] = useState<any>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (isEdicao && matricula) {
      setIsLoadingDados(true);
      catequizandoService
        .obterPorMatricula(Number(matricula))
        .then((dados) => {
          setNome(dados.nome || '');
          setCpf(dados.cpf || '');
          setDataNascimento(dados.dataNascimento || '');
          setTelefone(dados.telefone || '');
          setEmail(dados.email || '');
          setCep(dados.cep || '');
          setEnderecoCompleto(dados.enderecoCompleto || '');
          setNomePai(dados.nomePai || '');
          setEstadoCivilPai(dados.estadoCivilPai || '');
          setTelefonePai(dados.telefonePai || '');
          setNomeMae(dados.nomeMae || '');
          setEstadoCivilMae(dados.estadoCivilMae || '');
          setTelefoneMae(dados.telefoneMae || '');
          setBatizado(Boolean(dados.batizado));
          setUrlCertidaoBatismo(dados.urlCertidaoBatismo || '');
          setPrimeiraComunhao(Boolean(dados.primeiraComunhao));
          setUrlComprovanteComunhao(dados.urlComprovanteComunhao || '');
        })
        .catch(() => {
          setErro('Não foi possível carregar os dados cadastrais para edição.');
        })
        .finally(() => {
          setIsLoadingDados(false);
        });
    }
  }, [isEdicao, matricula]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!nome.trim()) {
      setErro('O campo Nome Completo é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    try {
      const dadosComuns = {
        nome: nome.trim(),
        telefone: telefone.trim(),
        email: email.trim(),
        dataNascimento: dataNascimento || undefined,
        cep: cep.trim(),
        enderecoCompleto: enderecoCompleto.trim(),
        nomePai: nomePai.trim(),
        estadoCivilPai: estadoCivilPai || '',
        telefonePai: telefonePai.trim(),
        nomeMae: nomeMae.trim(),
        estadoCivilMae: estadoCivilMae || '',
        telefoneMae: telefoneMae.trim(),
        batizado,
        urlCertidaoBatismo: urlCertidaoBatismo.trim(),
        primeiraComunhao,
        urlComprovanteComunhao: urlComprovanteComunhao.trim(),
      };

      if (isEdicao && matricula) {
        await catequizandoService.atualizar({
          matricula: Number(matricula),
          ...dadosComuns,
        });
        setToast({ tipo: 'success', mensagem: 'Cadastro do catequizando atualizado com sucesso.' });
      } else {
        await catequizandoService.cadastrar({
          ...dadosComuns,
          cpf: cpf.trim() || undefined,
        });
        setToast({ tipo: 'success', mensagem: 'Catequizando cadastrado com sucesso.' });
      }

      setTimeout(() => {
        navigate('/catequizandos');
      }, 900);
    } catch (err: any) {
      if (err.response?.status === 400) {
        setErro('Dados inválidos. Verifique os campos informados.');
      } else if (err.response?.status === 409) {
        setErro('Já existe um catequizando cadastrado com este CPF.');
      } else {
        setErro(err);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingDados) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-12 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-carmel-100" />
          <div className="space-y-2 flex-1">
            <div className="h-7 bg-carmel-100 rounded w-56" />
            <div className="h-4 bg-carmel-100 rounded w-72" />
          </div>
        </div>
        <div className="bg-white border border-carmel-200 rounded-2xl p-7 shadow-card space-y-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-11 bg-carmel-100 rounded-lg" />
              <div className="h-11 bg-carmel-100 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn pb-12">
        <div className="flex items-center gap-3">
          <Link
            to="/catequizandos"
            className="p-2 text-carmel-700 hover:text-carmel-950 rounded-lg bg-white border border-carmel-200 hover:bg-carmel-100 transition-colors"
            aria-label="Voltar para lista de catequizandos"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl text-carmel-950 tracking-tight">
              {isEdicao ? 'Editar Catequizando' : 'Novo Catequizando'}
            </h1>
            <p className="text-sm text-carmel-600 mt-0.5">
              {isEdicao
                ? `Atualize os dados pessoais, filiação e sacramentos da matrícula #${matricula}.`
                : 'Preencha os dados para registrar um novo catequizando na paróquia.'}
            </p>
          </div>
        </div>

        {erro && <ApiErrorAlert error={erro} />}

        <form onSubmit={handleSubmit} className="space-y-5">
          <section className="bg-white border border-carmel-200 rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
              <User className="w-4 h-4" />
              <span>Dados do(a) Catequizando(a)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Maria Clara dos Santos"
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                  Data de Nascimento
                </label>
                <input
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:bg-white focus:border-gold-500 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                  CPF (opcional)
                </label>
                <input
                  type="text"
                  disabled={isEdicao}
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder={isEdicao && !cpf ? 'Não informado' : '000.000.000-00'}
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 disabled:opacity-60 disabled:bg-carmel-100 disabled:cursor-not-allowed font-mono tabular-nums"
                />
                {isEdicao && (
                  <span className="text-[11px] text-carmel-500 mt-1 block">
                    O CPF é opcional e não é alterado após o cadastro inicial.
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(61) 99999-9999"
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                  E-mail de Contato
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contato@email.com"
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">CEP</label>
                <input
                  type="text"
                  value={cep}
                  onChange={(e) => setCep(e.target.value)}
                  placeholder="72000-000"
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500 font-mono tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-carmel-800 mb-1.5">
                  Endereço Completo
                </label>
                <input
                  type="text"
                  value={enderecoCompleto}
                  onChange={(e) => setEnderecoCompleto(e.target.value)}
                  placeholder="QSF 05 Conjunto A, Casa 12 — Taguatinga Sul"
                  className="w-full px-3.5 py-2.5 bg-carmel-50/70 border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:bg-white focus:border-gold-500"
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
              <Users className="w-4 h-4" />
              <span>Filiação (Opcional)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-carmel-50/60 border border-carmel-200 space-y-3">
                <div className="text-xs font-bold text-carmel-900 uppercase tracking-wider">
                  Pai
                </div>
                <div>
                  <label className="block text-xs font-semibold text-carmel-800 mb-1">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    value={nomePai}
                    onChange={(e) => setNomePai(e.target.value)}
                    placeholder="Nome do pai"
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-carmel-800 mb-1">
                    Estado civil
                  </label>
                  <select
                    value={estadoCivilPai}
                    onChange={(e) => setEstadoCivilPai(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:border-gold-500"
                  >
                    <option value="">Não informado</option>
                    {ESTADOS_CIVIS_PAI.map((ec) => (
                      <option key={ec} value={ec}>
                        {ec}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-carmel-800 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefonePai}
                    onChange={(e) => setTelefonePai(e.target.value)}
                    placeholder="(61) 99999-9999"
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:border-gold-500 tabular-nums"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-carmel-50/60 border border-carmel-200 space-y-3">
                <div className="text-xs font-bold text-carmel-900 uppercase tracking-wider">
                  Mãe
                </div>
                <div>
                  <label className="block text-xs font-semibold text-carmel-800 mb-1">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    value={nomeMae}
                    onChange={(e) => setNomeMae(e.target.value)}
                    placeholder="Nome da mãe"
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-carmel-800 mb-1">
                    Estado civil
                  </label>
                  <select
                    value={estadoCivilMae}
                    onChange={(e) => setEstadoCivilMae(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-sm text-carmel-950 focus:border-gold-500"
                  >
                    <option value="">Não informado</option>
                    {ESTADOS_CIVIS_MAE.map((ec) => (
                      <option key={ec} value={ec}>
                        {ec}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-carmel-800 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefoneMae}
                    onChange={(e) => setTelefoneMae(e.target.value)}
                    placeholder="(61) 99999-9999"
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-sm text-carmel-950 placeholder-carmel-500 focus:border-gold-500 tabular-nums"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white border border-carmel-200 rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-700">
              <FileCheck2 className="w-4 h-4" />
              <span>Sacramentos e Comprovantes</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-carmel-50/60 border border-carmel-200 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-carmel-950">
                  <input
                    type="checkbox"
                    checked={batizado}
                    onChange={(e) => setBatizado(e.target.checked)}
                    className="w-4 h-4 rounded border-carmel-300 text-carmel-800 focus:ring-gold-500"
                  />
                  <span>Batizado(a)</span>
                </label>

                <div>
                  <label className="block text-xs font-semibold text-carmel-700 mb-1">
                    Link da Certidão de Batismo (opcional)
                  </label>
                  <input
                    type="url"
                    value={urlCertidaoBatismo}
                    onChange={(e) => setUrlCertidaoBatismo(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-xs text-carmel-950 placeholder-carmel-500 focus:border-gold-500"
                  />
                  {urlCertidaoBatismo && (
                    <a
                      href={urlCertidaoBatismo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:text-carmel-950"
                    >
                      <span>Abrir comprovante atual</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-carmel-50/60 border border-carmel-200 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-carmel-950">
                  <input
                    type="checkbox"
                    checked={primeiraComunhao}
                    onChange={(e) => setPrimeiraComunhao(e.target.checked)}
                    className="w-4 h-4 rounded border-carmel-300 text-carmel-800 focus:ring-gold-500"
                  />
                  <span>Já fez a 1ª Comunhão</span>
                </label>

                <div>
                  <label className="block text-xs font-semibold text-carmel-700 mb-1">
                    Link do Comprovante da 1ª Comunhão (opcional)
                  </label>
                  <input
                    type="url"
                    value={urlComprovanteComunhao}
                    onChange={(e) => setUrlComprovanteComunhao(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-white border border-carmel-200 rounded-lg text-xs text-carmel-950 placeholder-carmel-500 focus:border-gold-500"
                  />
                  {urlComprovanteComunhao && (
                    <a
                      href={urlComprovanteComunhao}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:text-carmel-950"
                    >
                      <span>Abrir comprovante atual</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              to="/catequizandos"
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-carmel-700 hover:text-carmel-950 hover:bg-carmel-100 transition-colors"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-carmel-800 hover:bg-carmel-700 disabled:opacity-60 text-carmel-50 font-semibold text-xs transition-colors shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Salvar Catequizando</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </>
  );
};
