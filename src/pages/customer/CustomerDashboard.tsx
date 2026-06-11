import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import Card, { CardHeader, CardContent } from '../../components/Card';
import { StatCard } from '../../components/Card';
import Button from '../../components/Button';
import ScoreBadge from '../../components/ScoreBadge';
import { TrendingUp, AlertCircle, CheckCircle, CreditCard, Calendar } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface CustomerData {
  id: string;
  name: string;
  email: string;
  phone: string;
  creditScore: number;
}

interface DashboardMetrics {
  totalPurchases: number;
  totalSpent: number;
  pendingInstallments: number;
  paidInstallments: number;
  overdueInstallments: number;
  nextPaymentAmount: number;
  nextPaymentDate: string | null;
}

export default function CustomerDashboard() {
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalPurchases: 0,
    totalSpent: 0,
    pendingInstallments: 0,
    paidInstallments: 0,
    overdueInstallments: 0,
    nextPaymentAmount: 0,
    nextPaymentDate: null,
  });
  const [statusData, setStatusData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomerData();
  }, []);

  const loadCustomerData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customerData } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customerData) return;

      const { data: creditScoreResult } = await supabase
        .rpc('get_customer_credit_score', { p_customer_id: customerData.id });

      setCustomer({
        id: customerData.id,
        name: customerData.name,
        email: customerData.email,
        phone: customerData.phone,
        creditScore: creditScoreResult || 500,
      });

      const { data: sales } = await supabase
        .from('sales')
        .select('*')
        .eq('customer_id', customerData.id)
        .eq('status', 'active');

      const { data: installments } = await supabase
        .from('installments')
        .select('*')
        .eq('customer_id', customerData.id)
        .order('due_date', { ascending: true });

      const pending = installments?.filter(i => i.status === 'pending') || [];
      const paid = installments?.filter(i => i.status === 'paid') || [];
      const overdue = installments?.filter(i => i.status === 'overdue') || [];

      const nextPayment = pending.length > 0 ? pending[0] : null;

      setMetrics({
        totalPurchases: sales?.length || 0,
        totalSpent: sales?.reduce((sum, s) => sum + parseFloat(s.total_amount), 0) || 0,
        pendingInstallments: pending.length,
        paidInstallments: paid.length,
        overdueInstallments: overdue.length,
        nextPaymentAmount: nextPayment ? parseFloat(nextPayment.amount) : 0,
        nextPaymentDate: nextPayment?.due_date || null,
      });

      setStatusData([
        { name: 'Pagas', value: paid.length, color: '#10b981' },
        { name: 'Pendentes', value: pending.length, color: '#3b82f6' },
        { name: 'Atrasadas', value: overdue.length, color: '#ef4444' },
      ]);

      await supabase
        .from('customers')
        .update({ last_login: new Date().toISOString() })
        .eq('id', customerData.id);

    } catch (error) {
      console.error('Error loading customer data:', error);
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 text-sm">Carregando suas informações...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div className="text-center">
          <p className="text-gray-900 font-medium text-lg mb-2">Ops! Algo deu errado</p>
          <p className="text-gray-600">Não conseguimos encontrar seus dados. Tente fazer login novamente.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Olá, {customer.name.split(' ')[0]}!</h1>
        <p className="mt-1 text-gray-600">Bem-vindo ao seu portal do cliente</p>
      </div>

      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 mb-2">Seu Score de Crédito</p>
              <div className="flex items-center gap-4">
                <ScoreBadge score={customer.creditScore} size="lg" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{customer.creditScore}</p>
                  <p className="text-sm text-gray-600">de 1000 pontos</p>
                </div>
              </div>
            </div>
            <CreditCard className="h-16 w-16 text-blue-400 opacity-50" />
          </div>
        </CardContent>
      </Card>

      {metrics.nextPaymentDate && (
        <Card className="border-yellow-200 bg-gradient-to-r from-yellow-50 to-orange-50 hover:shadow-lg transition-all duration-200">
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-yellow-900 mb-1 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Próximo Pagamento
                </p>
                <p className="text-2xl font-bold text-yellow-800">{formatCurrency(metrics.nextPaymentAmount)}</p>
                <p className="text-sm text-yellow-700 mt-1">Vence em {formatDate(metrics.nextPaymentDate)}</p>
                <p className="text-xs text-yellow-600 mt-2">
                  Não esqueça! Pague em dia para manter seu score de crédito
                </p>
              </div>
              <div className="text-yellow-600">
                <Calendar className="h-12 w-12" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total de Compras"
          value={metrics.totalPurchases}
          icon={<CreditCard className="h-6 w-6 text-blue-600" />}
        />
        <StatCard
          title="Parcelas Pagas"
          value={metrics.paidInstallments}
          icon={<CheckCircle className="h-6 w-6 text-green-600" />}
        />
        <StatCard
          title="Parcelas Pendentes"
          value={metrics.pendingInstallments}
          icon={<TrendingUp className="h-6 w-6 text-blue-600" />}
        />
        <StatCard
          title="Parcelas Atrasadas"
          value={metrics.overdueInstallments}
          icon={<AlertCircle className="h-6 w-6 text-red-600" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Status das Parcelas</h3>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Resumo Financeiro</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                <span className="text-gray-600">Total Gasto</span>
                <span className="text-xl font-bold text-gray-900">{formatCurrency(metrics.totalSpent)}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                <span className="text-gray-600">Compras Realizadas</span>
                <span className="text-xl font-bold text-blue-600">{metrics.totalPurchases}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                <span className="text-gray-600">Taxa de Pagamento</span>
                <span className="text-xl font-bold text-green-600">
                  {metrics.paidInstallments + metrics.pendingInstallments + metrics.overdueInstallments > 0
                    ? Math.round((metrics.paidInstallments / (metrics.paidInstallments + metrics.pendingInstallments + metrics.overdueInstallments)) * 100)
                    : 0}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {metrics.overdueInstallments > 0 && (
        <Card className="border-red-300 bg-gradient-to-r from-red-50 to-pink-50 animate-pulse">
          <CardContent>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="rounded-full bg-red-100 p-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-red-900 mb-1">Atenção: Parcelas em Atraso</h4>
                <p className="text-sm text-red-700 mb-3">
                  Você possui {metrics.overdueInstallments} parcela(s) em atraso.
                </p>
                <p className="text-xs text-red-600 mb-3">
                  Parcelas atrasadas podem impactar negativamente seu score de crédito e gerar juros e multas.
                </p>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'customer/installments' }))}
                  className="bg-red-600 hover:bg-red-700"
                >
                  Ver Parcelas Atrasadas
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
