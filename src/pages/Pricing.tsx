import { useState, useEffect } from 'react';
import { Check, Zap, Crown, Building2, ArrowRight, Gift } from 'lucide-react';
import Button from '../components/Button';
import { subscriptionService } from '../services/subscriptionService';
import { supabase } from '../lib/supabase';

interface PlanFeature {
  text: string;
  included: boolean;
}

interface Plan {
  id: string;
  name: string;
  icon: typeof Zap;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  popular: boolean;
  features: PlanFeature[];
  cta: string;
  highlight?: string;
}

const plans: Plan[] = [
  {
    id: 'free',
    name: 'Gratuito',
    icon: Gift,
    description: 'Ideal para testar a plataforma',
    monthlyPrice: 0,
    annualPrice: 0,
    popular: false,
    cta: 'Começar Grátis',
    features: [
      { text: 'Até 10 clientes ativos', included: true },
      { text: '1 usuário', included: true },
      { text: 'Gestão de vendas', included: true },
      { text: 'Controle de parcelas', included: true },
      { text: 'Carnês digitais', included: true },
      { text: 'Relatórios básicos', included: true },
      { text: 'Suporte por email', included: true },
      { text: 'Análise de crédito', included: false },
      { text: 'WhatsApp automático', included: false },
      { text: 'Portal do cliente', included: false },
      { text: 'IA Advisor', included: false },
    ],
  },
  {
    id: 'basic',
    name: 'Inicial',
    icon: Zap,
    description: 'Ideal para começar seu negócio',
    monthlyPrice: 97,
    annualPrice: 77,
    popular: false,
    cta: 'Teste 14 Dias Grátis',
    features: [
      { text: 'Até 100 clientes ativos', included: true },
      { text: '1 usuário', included: true },
      { text: 'Gestão de vendas completa', included: true },
      { text: 'Controle de parcelas', included: true },
      { text: 'Carnês digitais', included: true },
      { text: 'Relatórios essenciais', included: true },
      { text: 'Suporte por email', included: true },
      { text: 'Análise de crédito', included: false },
      { text: 'WhatsApp automático', included: false },
      { text: 'IA Advisor', included: false },
    ],
  },
  {
    id: 'professional',
    name: 'Profissional',
    icon: Crown,
    description: 'Para lojas em crescimento',
    monthlyPrice: 297,
    annualPrice: 237,
    popular: true,
    cta: 'Iniciar Teste Grátis',
    highlight: 'Mais Vendido',
    features: [
      { text: 'Até 500 clientes ativos', included: true },
      { text: 'Até 5 usuários', included: true },
      { text: 'Gestão completa de vendas', included: true },
      { text: 'Controle avançado de parcelas', included: true },
      { text: 'Carnês e boletos', included: true },
      { text: 'Análise de crédito (score)', included: true },
      { text: 'WhatsApp automático', included: true },
      { text: 'Relatórios avançados', included: true },
      { text: 'Dashboard inteligente', included: true },
      { text: 'Suporte prioritário', included: true },
      { text: 'Portal do cliente', included: true },
      { text: 'IA Advisor básico', included: true },
    ],
  },
  {
    id: 'enterprise',
    name: 'Empresarial',
    icon: Building2,
    description: 'Solução completa para sua empresa',
    monthlyPrice: 597,
    annualPrice: 477,
    popular: false,
    cta: 'Falar com Vendas',
    features: [
      { text: 'Clientes ilimitados', included: true },
      { text: 'Usuários ilimitados', included: true },
      { text: 'Todas as funcionalidades Pro', included: true },
      { text: 'IA Advisor completo', included: true },
      { text: 'Integrações (gateways)', included: true },
      { text: 'API de acesso', included: true },
      { text: 'Relatórios customizados', included: true },
      { text: 'Múltiplas lojas', included: true },
      { text: 'Suporte dedicado', included: true },
      { text: 'Onboarding personalizado', included: true },
      { text: 'Gerente de conta', included: true },
      { text: 'SLA garantido', included: true },
    ],
  },
];

export default function Pricing() {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCurrentSubscription();
  }, []);

  const loadCurrentSubscription = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (storeData) {
        const subscription = await subscriptionService.getCurrentSubscription(storeData.id);
        setCurrentSubscription(subscription);
      }
    } catch (error) {
      console.error('Error loading subscription:', error);
    }
  };

  const handleSelectPlan = async (planId: string) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Por favor, faça login para continuar.');
        return;
      }

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) {
        alert('Loja não encontrada. Por favor, entre em contato com o suporte.');
        return;
      }

      if (currentSubscription) {
        alert('Você já possui uma assinatura. Acesse a página de Configurações para gerenciar seu plano.');
      } else {
        await subscriptionService.createSubscription(storeData.id, planId, billingPeriod);
        alert('Assinatura criada com sucesso!');
        window.location.reload();
      }
    } catch (error) {
      console.error('Error selecting plan:', error);
      alert('Erro ao selecionar plano. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-slate-900 mb-4">
            Escolha o Plano Ideal
          </h1>
          <p className="text-xl text-slate-600 mb-8">
            Transforme sua gestão de crédito com tecnologia e inteligência artificial
          </p>

          <div className="inline-flex items-center bg-white rounded-full p-1 shadow-lg">
            <button
              onClick={() => setBillingPeriod('monthly')}
              className={`px-8 py-3 rounded-full font-medium transition-all ${
                billingPeriod === 'monthly'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mensal
            </button>
            <button
              onClick={() => setBillingPeriod('annual')}
              className={`px-8 py-3 rounded-full font-medium transition-all relative ${
                billingPeriod === 'annual'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Anual
              <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap">
                Economize 20%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-16">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const price = billingPeriod === 'monthly' ? plan.monthlyPrice : plan.annualPrice;

            return (
              <div
                key={plan.id}
                className={`relative bg-white rounded-2xl shadow-xl overflow-hidden transition-all hover:scale-105 ${
                  plan.popular ? 'ring-4 ring-blue-500 ring-opacity-50' : ''
                }`}
              >
                {plan.highlight && (
                  <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white text-center py-2 px-4 font-semibold text-sm">
                    {plan.highlight}
                  </div>
                )}

                <div className="p-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-3 rounded-xl ${
                      plan.popular ? 'bg-blue-100' : 'bg-slate-100'
                    }`}>
                      <Icon className={`w-6 h-6 ${
                        plan.popular ? 'text-blue-600' : 'text-slate-600'
                      }`} />
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900">{plan.name}</h3>
                  </div>

                  <p className="text-slate-600 mb-6">{plan.description}</p>

                  <div className="mb-6">
                    <div className="flex items-baseline gap-2">
                      <span className="text-5xl font-bold text-slate-900">
                        R$ {price}
                      </span>
                      <span className="text-slate-600">/mês</span>
                    </div>
                    {billingPeriod === 'annual' && (
                      <p className="text-sm text-green-600 font-medium mt-2">
                        Cobrado anualmente: R$ {price * 12}
                      </p>
                    )}
                  </div>

                  <Button
                    onClick={() => handleSelectPlan(plan.id)}
                    disabled={loading || (currentSubscription?.plan_id === plan.id)}
                    className={`w-full mb-6 ${
                      plan.popular
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : plan.id === 'free'
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                    } ${currentSubscription?.plan_id === plan.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {currentSubscription?.plan_id === plan.id ? 'Plano Atual' : plan.cta}
                    {currentSubscription?.plan_id !== plan.id && <ArrowRight className="w-4 h-4 ml-2" />}
                  </Button>

                  <div className="space-y-3">
                    {plan.features.map((feature, index) => (
                      <div
                        key={index}
                        className={`flex items-start gap-3 ${
                          !feature.included ? 'opacity-40' : ''
                        }`}
                      >
                        <Check
                          className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
                            feature.included ? 'text-green-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-slate-700 text-sm">{feature.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            Precisa de algo customizado?
          </h2>
          <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
            Oferecemos soluções personalizadas para redes, franquias e empresas com necessidades específicas.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button className="bg-slate-900 hover:bg-slate-800 text-white">
              Solicitar Proposta Enterprise
            </Button>
            <Button className="bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-900">
              Agendar Demonstração
            </Button>
          </div>
        </div>

        <div className="mt-16 text-center">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-lg">
              <div className="text-3xl font-bold text-blue-600 mb-2">14 dias</div>
              <div className="text-slate-600">Teste grátis sem cartão</div>
            </div>
            <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-lg">
              <div className="text-3xl font-bold text-blue-600 mb-2">24/7</div>
              <div className="text-slate-600">Suporte em português</div>
            </div>
            <div className="bg-white/80 backdrop-blur rounded-xl p-6 shadow-lg">
              <div className="text-3xl font-bold text-blue-600 mb-2">99.9%</div>
              <div className="text-slate-600">Uptime garantido</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
