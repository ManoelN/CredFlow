import { useState, useEffect } from 'react';
import { Crown, CheckCircle, AlertCircle, CreditCard, Calendar, TrendingUp, Gift, Zap, Building2 } from 'lucide-react';
import Card, { CardContent, CardHeader } from './Card';
import Button from './Button';
import Modal from './Modal';
import { subscriptionService, Subscription, Invoice } from '../services/subscriptionService';
import { supabase } from '../lib/supabase';

export default function SubscriptionManager() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const loadSubscriptionData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      const [subData, invoicesData] = await Promise.all([
        subscriptionService.getCurrentSubscription(storeData.id),
        subscriptionService.getInvoices(storeData.id),
      ]);

      setSubscription(subData);
      setInvoices(invoicesData);
    } catch (error) {
      console.error('Error loading subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    if (!subscription || !selectedPlan) return;

    try {
      setLoading(true);
      await subscriptionService.upgradePlan(subscription.id, selectedPlan, billingPeriod);
      alert('Plano atualizado com sucesso!');
      setShowUpgradeModal(false);
      await loadSubscriptionData();
    } catch (error) {
      console.error('Error upgrading plan:', error);
      alert('Erro ao atualizar plano. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!subscription) return;

    if (!confirm('Tem certeza que deseja cancelar sua assinatura? Você perderá acesso aos recursos premium no fim do período atual.')) {
      return;
    }

    try {
      setLoading(true);
      await subscriptionService.cancelSubscription(subscription.id);
      alert('Assinatura cancelada. Você ainda terá acesso até o fim do período atual.');
      await loadSubscriptionData();
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      alert('Erro ao cancelar assinatura. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const getPlanIcon = (planId: string) => {
    switch (planId) {
      case 'free':
        return <Gift className="h-6 w-6 text-green-600" />;
      case 'basic':
        return <Zap className="h-6 w-6 text-blue-600" />;
      case 'professional':
        return <Crown className="h-6 w-6 text-purple-600" />;
      case 'enterprise':
        return <Building2 className="h-6 w-6 text-slate-600" />;
      default:
        return <Crown className="h-6 w-6 text-gray-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      active: { label: 'Ativa', className: 'bg-green-100 text-green-800 border-green-200' },
      trialing: { label: 'Em Teste', className: 'bg-blue-100 text-blue-800 border-blue-200' },
      cancelled: { label: 'Cancelada', className: 'bg-red-100 text-red-800 border-red-200' },
      expired: { label: 'Expirada', className: 'bg-gray-100 text-gray-800 border-gray-200' },
      past_due: { label: 'Vencida', className: 'bg-orange-100 text-orange-800 border-orange-200' },
    };

    const badge = badges[status as keyof typeof badges] || badges.active;

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${badge.className}`}>
        {badge.label}
      </span>
    );
  };

  const availablePlans = [
    { id: 'free', name: 'Gratuito', monthlyPrice: 0, annualPrice: 0 },
    { id: 'basic', name: 'Inicial', monthlyPrice: 97, annualPrice: 77 },
    { id: 'professional', name: 'Profissional', monthlyPrice: 297, annualPrice: 237 },
    { id: 'enterprise', name: 'Empresarial', monthlyPrice: 597, annualPrice: 477 },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Nenhuma assinatura encontrada</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {getPlanIcon(subscription.plan_id)}
              <div>
                <h3 className="text-xl font-bold text-gray-900">Plano {subscription.plan.name}</h3>
                <p className="text-sm text-gray-600">{subscription.plan.description}</p>
              </div>
            </div>
            {getStatusBadge(subscription.status)}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="h-5 w-5 text-blue-600" />
                <p className="text-sm font-medium text-blue-900">Valor</p>
              </div>
              <p className="text-2xl font-bold text-blue-700">
                {subscription.plan_id === 'free'
                  ? 'Grátis'
                  : formatCurrency(
                      subscription.billing_period === 'monthly'
                        ? subscription.plan.monthly_price
                        : subscription.plan.annual_price
                    )}
                {subscription.plan_id !== 'free' && (
                  <span className="text-sm font-normal text-blue-600">
                    /{subscription.billing_period === 'monthly' ? 'mês' : 'ano'}
                  </span>
                )}
              </p>
            </div>

            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="h-5 w-5 text-green-600" />
                <p className="text-sm font-medium text-green-900">Período Atual</p>
              </div>
              <p className="text-sm text-green-700">
                {formatDate(subscription.current_period_start)} até {formatDate(subscription.current_period_end)}
              </p>
            </div>

            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-purple-600" />
                <p className="text-sm font-medium text-purple-900">Limites</p>
              </div>
              <p className="text-sm text-purple-700">
                {subscription.plan.features.max_customers === null
                  ? 'Clientes ilimitados'
                  : `Até ${subscription.plan.features.max_customers} clientes`}
              </p>
              <p className="text-sm text-purple-700">
                {subscription.plan.features.max_users === null
                  ? 'Usuários ilimitados'
                  : `Até ${subscription.plan.features.max_users} usuário(s)`}
              </p>
            </div>
          </div>

          {subscription.status === 'trialing' && subscription.trial_end && (
            <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-900">Período de Teste</p>
                  <p className="text-sm text-yellow-700">
                    Seu teste gratuito termina em {formatDate(subscription.trial_end)}. Após isso, você será cobrado automaticamente.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            {subscription.plan_id !== 'enterprise' && (
              <Button
                onClick={() => setShowUpgradeModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                Fazer Upgrade
              </Button>
            )}
            {subscription.plan_id !== 'free' && subscription.status !== 'cancelled' && (
              <Button
                variant="secondary"
                onClick={handleCancelSubscription}
              >
                Cancelar Assinatura
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {invoices.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold text-gray-900">Histórico de Faturas</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {invoices.slice(0, 5).map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div>
                    <p className="font-medium text-gray-900">{invoice.invoice_number}</p>
                    <p className="text-sm text-gray-600">Vencimento: {formatDate(invoice.due_date)}</p>
                    {invoice.paid_at && (
                      <p className="text-sm text-green-600">Pago em {formatDate(invoice.paid_at)}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-gray-900">{formatCurrency(invoice.amount)}</p>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        invoice.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : invoice.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {invoice.status === 'paid' ? 'Pago' : invoice.status === 'pending' ? 'Pendente' : 'Falhou'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Modal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        title="Fazer Upgrade do Plano"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-center gap-2 mb-4">
            <button
              onClick={() => setBillingPeriod('monthly')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                billingPeriod === 'monthly'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Mensal
            </button>
            <button
              onClick={() => setBillingPeriod('annual')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                billingPeriod === 'annual'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Anual (20% off)
            </button>
          </div>

          <div className="space-y-3">
            {availablePlans
              .filter((plan) => plan.id !== subscription.plan_id)
              .map((plan) => {
                const price = billingPeriod === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
                return (
                  <button
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                      selectedPlan === plan.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-gray-900">{plan.name}</p>
                        <p className="text-sm text-gray-600">
                          {plan.id === 'free' ? 'Grátis' : `${formatCurrency(price)}/${billingPeriod === 'monthly' ? 'mês' : 'ano'}`}
                        </p>
                      </div>
                      {selectedPlan === plan.id && (
                        <CheckCircle className="h-6 w-6 text-blue-600" />
                      )}
                    </div>
                  </button>
                );
              })}
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setShowUpgradeModal(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={handleUpgrade}
              disabled={!selectedPlan || loading}
            >
              {loading ? 'Processando...' : 'Confirmar Upgrade'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
