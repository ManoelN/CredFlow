import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { StatCard } from '../components/Card';
import Card, { CardHeader, CardContent } from '../components/Card';
import Button from '../components/Button';
import { DollarSign, TrendingUp, AlertCircle, CheckCircle, Brain, ArrowRight, Filter, X } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DashboardMetrics, Customer } from '../types';

export default function Dashboard() {
  const { store } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalReceivable: 0,
    pendingInstallments: 0,
    paidInstallments: 0,
    overdueInstallments: 0,
    totalReceived: 0,
    totalExpenses: 0,
    balance: 0,
  });
  const [cashFlowData, setCashFlowData] = useState<any[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

  useEffect(() => {
    if (store) {
      loadCustomers();
      loadDashboardData();
    } else {
      setLoading(false);
    }
  }, [store]);

  useEffect(() => {
    if (store) {
      loadDashboardData();
    }
  }, [selectedCustomerId, store]);

  const loadCustomers = async () => {
    if (!store) return;

    try {
      const { data, error } = await supabase
        .from('customers')
        .select('id, name')
        .eq('store_id', store.id)
        .eq('status', 'active')
        .order('name');

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const loadDashboardData = async () => {
    if (!store) return;

    try {
      let installmentsQuery = supabase
        .from('installments')
        .select('amount, status, due_date')
        .eq('store_id', store.id);

      if (selectedCustomerId) {
        installmentsQuery = installmentsQuery.eq('customer_id', selectedCustomerId);
      }

      let paymentsQuery = supabase
        .from('payments')
        .select('amount, payment_date, installment:installments!inner(customer_id)')
        .eq('store_id', store.id);

      if (selectedCustomerId) {
        paymentsQuery = paymentsQuery.eq('installment.customer_id', selectedCustomerId);
      }

      const [{ data: installments }, { data: payments }, { data: expenses }] = await Promise.all([
        installmentsQuery,
        paymentsQuery,
        supabase
          .from('expenses')
          .select('amount, expense_date')
          .eq('store_id', store.id)
      ]);

      const pending = installments?.filter(i => i.status === 'pending') || [];
      const paid = installments?.filter(i => i.status === 'paid') || [];
      const overdue = installments?.filter(i => i.status === 'overdue') || [];

      const totalReceivable = pending.reduce((sum, i) => sum + parseFloat(i.amount), 0);
      const totalReceived = payments?.reduce((sum, p) => sum + parseFloat(p.amount), 0) || 0;
      const totalExpenses = expenses?.reduce((sum, e) => sum + parseFloat(e.amount), 0) || 0;

      setMetrics({
        totalReceivable,
        pendingInstallments: pending.length,
        paidInstallments: paid.length,
        overdueInstallments: overdue.length,
        totalReceived,
        totalExpenses,
        balance: totalReceived - totalExpenses,
      });

      setStatusData([
        { name: 'Pagas', value: paid.length, color: '#10b981' },
        { name: 'Pendentes', value: pending.length, color: '#3b82f6' },
        { name: 'Atrasadas', value: overdue.length, color: '#ef4444' },
      ]);

      const last6Months = Array.from({ length: 6 }, (_, i) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (5 - i));
        return {
          month: date.toLocaleDateString('pt-BR', { month: 'short' }),
          receitas: 0,
          despesas: 0,
        };
      });

      payments?.forEach(payment => {
        const paymentDate = new Date(payment.payment_date);
        const monthIndex = last6Months.findIndex(m => {
          const date = new Date();
          date.setMonth(date.getMonth() - (5 - last6Months.indexOf(m)));
          return paymentDate.getMonth() === date.getMonth() &&
                 paymentDate.getFullYear() === date.getFullYear();
        });
        if (monthIndex !== -1) {
          last6Months[monthIndex].receitas += parseFloat(payment.amount);
        }
      });

      expenses?.forEach(expense => {
        const expenseDate = new Date(expense.expense_date);
        const monthIndex = last6Months.findIndex(m => {
          const date = new Date();
          date.setMonth(date.getMonth() - (5 - last6Months.indexOf(m)));
          return expenseDate.getMonth() === date.getMonth() &&
                 expenseDate.getFullYear() === date.getFullYear();
        });
        if (monthIndex !== -1) {
          last6Months[monthIndex].despesas += parseFloat(expense.amount);
        }
      });

      setCashFlowData(last6Months);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);
  const hasNoData = metrics.paidInstallments === 0 && metrics.pendingInstallments === 0 && metrics.overdueInstallments === 0;

  return (
    <div className="space-y-6">{hasNoData && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent>
            <div className="text-center py-8">
              <Brain className="h-16 w-16 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Bem-vindo ao CrediFlow!</h3>
              <p className="text-gray-600 mb-4">
                Comece cadastrando seus clientes e registrando vendas para ver seus dados aqui.
              </p>
              <div className="flex gap-3 justify-center">
                <Button
                  onClick={() => {
                    const event = new CustomEvent('navigate', { detail: 'customers' });
                    window.dispatchEvent(event);
                  }}
                  variant="primary"
                >
                  Cadastrar Cliente
                </Button>
                <Button
                  onClick={() => {
                    const event = new CustomEvent('navigate', { detail: 'sales' });
                    window.dispatchEvent(event);
                  }}
                  variant="secondary"
                >
                  Registrar Venda
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-gray-600">
            {selectedCustomerId ? `Visão do cliente: ${selectedCustomer?.name}` : 'Visão geral do seu negócio'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedCustomerId && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedCustomerId('')}
            >
              <X className="h-4 w-4 mr-1" />
              Limpar Filtro
            </Button>
          )}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
            >
              <option value="">Todos os clientes</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="A Receber"
          value={formatCurrency(metrics.totalReceivable)}
          icon={<DollarSign className="h-6 w-6 text-blue-600" />}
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
            <h3 className="text-lg font-semibold text-gray-900">Fluxo de Caixa (6 meses)</h3>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={cashFlowData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  labelStyle={{ color: '#000' }}
                />
                <Legend />
                <Bar dataKey="receitas" fill="#10b981" name="Receitas" />
                <Bar dataKey="despesas" fill="#ef4444" name="Despesas" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Total Recebido</p>
              <p className="mt-2 text-2xl font-bold text-green-600">{formatCurrency(metrics.totalReceived)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Total Despesas</p>
              <p className="mt-2 text-2xl font-bold text-red-600">{formatCurrency(metrics.totalExpenses)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Saldo</p>
              <p className={`mt-2 text-2xl font-bold ${metrics.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(metrics.balance)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {metrics.overdueInstallments > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardContent>
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
              <div>
                <h4 className="text-sm font-semibold text-red-900">Atenção: Aumento de inadimplência</h4>
                <p className="text-sm text-red-700">
                  Você possui {metrics.overdueInstallments} parcelas em atraso.
                  Considere entrar em contato com os clientes.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Brain className="h-8 w-8 text-purple-600 mr-4" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Inteligência e Insights</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Análises avançadas, previsões de fluxo de caixa e recomendações personalizadas
                </p>
              </div>
            </div>
            <Button
              onClick={() => {
                const event = new CustomEvent('navigate', { detail: 'insights' });
                window.dispatchEvent(event);
              }}
              variant="primary"
            >
              Ver Insights
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
