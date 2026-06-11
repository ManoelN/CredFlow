import { useState, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import Input from '../components/Input';
import Button from '../components/Button';
import {
  TrendingUp,
  Users,
  DollarSign,
  Shield,
  BarChart3,
  Clock,
  CheckCircle2,
  Star,
  ArrowRight,
  X
} from 'lucide-react';

interface LoginProps {
  onToggleRegister: () => void;
}

export default function Login({ onToggleRegister }: LoginProps) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signIn(email, password);
    } catch (err: any) {
      setError(err.message || 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="fixed top-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-b border-gray-200 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <img
                src="/chatgpt_image_21_de_jan._de_2026,_16_03_02.png"
                alt="CrediFlow"
                className="h-20"
              />
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'customer/dashboard' }))}
                className="text-gray-600 hover:text-gray-900 font-medium transition-colors"
              >
                Portal do Cliente
              </button>
              <button
                onClick={() => setShowLoginModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-all transform hover:scale-105"
              >
                Entrar
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 via-white to-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center space-x-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Star className="w-4 h-4" />
                <span>Plataforma de Gestão de Crédito</span>
              </div>
              <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
                Gestão de Crédito
                <span className="block text-blue-600">Inteligente e Eficiente</span>
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Transforme a gestão do seu crediário com inteligência artificial, análise de crédito automatizada e controle total sobre suas vendas parceladas.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={onToggleRegister}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl"
                >
                  <span>Começar Gratuitamente</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setShowLoginModal(true)}
                  className="bg-white hover:bg-gray-50 text-gray-900 px-8 py-4 rounded-lg font-semibold text-lg border-2 border-gray-300 transition-all"
                >
                  Fazer Login
                </button>
              </div>
              <div className="mt-8 flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <span>14 dias grátis</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <span>Sem cartão de crédito</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <span>Cancele quando quiser</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl shadow-2xl p-8 transform hover:scale-105 transition-transform duration-300">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-white/80 text-sm">Taxa de Inadimplência</span>
                    <TrendingUp className="w-5 h-5 text-green-300" />
                  </div>
                  <div className="text-4xl font-bold text-white mb-2">-47%</div>
                  <div className="text-green-300 text-sm">Redução média com IA</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <div className="text-2xl font-bold text-white mb-1">R$ 2.5M+</div>
                    <div className="text-white/80 text-sm">Crédito gerenciado</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <div className="text-2xl font-bold text-white mb-1">15k+</div>
                    <div className="text-white/80 text-sm">Clientes ativos</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Tudo que você precisa para gerenciar seu crediário
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Recursos profissionais para transformar a gestão do seu crédito
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-gray-50 rounded-xl p-8 hover:shadow-xl transition-shadow border border-gray-200">
              <div className="bg-blue-600 w-14 h-14 rounded-lg flex items-center justify-center mb-6">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Análise de Crédito com IA</h3>
              <p className="text-gray-600 leading-relaxed">
                Aprovação automática baseada em histórico de compras, score interno e análise comportamental do cliente.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 hover:shadow-xl transition-shadow border border-gray-200">
              <div className="bg-green-600 w-14 h-14 rounded-lg flex items-center justify-center mb-6">
                <DollarSign className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Controle Financeiro Total</h3>
              <p className="text-gray-600 leading-relaxed">
                Gestão completa de vendas, parcelas, recebimentos e despesas em um único lugar com relatórios detalhados.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 hover:shadow-xl transition-shadow border border-gray-200">
              <div className="bg-orange-600 w-14 h-14 rounded-lg flex items-center justify-center mb-6">
                <Clock className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Cobranças Automatizadas</h3>
              <p className="text-gray-600 leading-relaxed">
                Notificações automáticas por WhatsApp, e-mail e SMS. Lembretes antes do vencimento e alertas de atraso.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 hover:shadow-xl transition-shadow border border-gray-200">
              <div className="bg-cyan-600 w-14 h-14 rounded-lg flex items-center justify-center mb-6">
                <Users className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Portal do Cliente</h3>
              <p className="text-gray-600 leading-relaxed">
                Seus clientes acessam suas compras, parcelas e podem negociar dívidas diretamente pelo aplicativo.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 hover:shadow-xl transition-shadow border border-gray-200">
              <div className="bg-red-600 w-14 h-14 rounded-lg flex items-center justify-center mb-6">
                <BarChart3 className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Relatórios Inteligentes</h3>
              <p className="text-gray-600 leading-relaxed">
                Análises detalhadas de inadimplência, previsão de recebimentos e insights para tomada de decisão.
              </p>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 hover:shadow-xl transition-shadow border border-gray-200">
              <div className="bg-yellow-600 w-14 h-14 rounded-lg flex items-center justify-center mb-6">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Score Interno de Crédito</h3>
              <p className="text-gray-600 leading-relaxed">
                Sistema próprio de pontuação que avalia o histórico e comportamento de pagamento de cada cliente.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 to-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Como funciona
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Simplifique sua gestão em 3 passos simples
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-6">
                1
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Cadastre seus clientes</h3>
              <p className="text-gray-600">
                Importe ou cadastre seus clientes com informações básicas e histórico de compras.
              </p>
            </div>
            <div className="text-center">
              <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-6">
                2
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Realize vendas parceladas</h3>
              <p className="text-gray-600">
                A IA analisa o crédito automaticamente e aprova ou sugere condições ideais de parcelamento.
              </p>
            </div>
            <div className="text-center">
              <div className="bg-blue-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-6">
                3
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Acompanhe e cobre</h3>
              <p className="text-gray-600">
                Sistema automatizado envia lembretes e você acompanha tudo em tempo real pelo painel.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              O que nossos clientes dizem
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                ))}
              </div>
              <p className="text-gray-700 mb-6 leading-relaxed">
                "Reduzi minha inadimplência em 60% nos primeiros 3 meses. O sistema de análise de crédito é impressionante!"
              </p>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                  MR
                </div>
                <div>
                  <div className="font-semibold text-gray-900">Maria Ribeiro</div>
                  <div className="text-sm text-gray-600">Loja de Móveis - SP</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                ))}
              </div>
              <p className="text-gray-700 mb-6 leading-relaxed">
                "Antes eu gastava horas controlando planilhas. Agora tenho tudo automatizado e mais tempo para vender."
              </p>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center text-white font-bold">
                  JS
                </div>
                <div>
                  <div className="font-semibold text-gray-900">João Silva</div>
                  <div className="text-sm text-gray-600">Magazine - RJ</div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
              <div className="flex mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                ))}
              </div>
              <p className="text-gray-700 mb-6 leading-relaxed">
                "O portal do cliente foi um diferencial. Agora eles mesmos acompanham e pagam sem eu precisar cobrar."
              </p>
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-orange-600 rounded-full flex items-center justify-center text-white font-bold">
                  AC
                </div>
                <div>
                  <div className="font-semibold text-gray-900">Ana Costa</div>
                  <div className="text-sm text-gray-600">Loja de Eletro - MG</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">
            Pronto para transformar sua gestão de crédito?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Comece gratuitamente hoje e veja a diferença em poucos dias
          </p>
          <button
            onClick={onToggleRegister}
            className="bg-white hover:bg-gray-100 text-blue-600 px-8 py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 inline-flex items-center space-x-2 shadow-xl"
          >
            <span>Começar Gratuitamente</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <p className="mt-6 text-blue-200 text-sm">
            14 dias de teste grátis • Sem cartão de crédito • Cancele quando quiser
          </p>
        </div>
      </section>

      <footer className="bg-gray-900 text-gray-400 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <img
                src="/chatgpt_image_21_de_jan._de_2026,_16_03_02.png"
                alt="CrediFlow"
                className="h-20 mb-4"
              />
              <p className="text-sm">
                Gestão inteligente de crédito e cobranças para o seu negócio.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Produto</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Funcionalidades</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Preços</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Segurança</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Empresa</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Sobre</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contato</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Suporte</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Central de Ajuda</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Tutoriais</a></li>
                <li><a href="#" className="hover:text-white transition-colors">API</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 text-sm text-center">
            <p>&copy; 2024 CrediFlow. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>

      {showLoginModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Entrar</h2>
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  type="email"
                  label="E-mail"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <Input
                  type="password"
                  label="Senha"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <Button
                  type="submit"
                  fullWidth
                  disabled={loading}
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <p className="text-gray-600">
                  Não tem uma conta?{' '}
                  <button
                    onClick={() => {
                      setShowLoginModal(false);
                      onToggleRegister();
                    }}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Cadastre-se
                  </button>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
