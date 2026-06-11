import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import Button from '../components/Button';
import { FileDown, TrendingUp, Users, DollarSign, AlertCircle, CheckCircle } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Reports() {
  const { store } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState<any>({
    salesByMonth: [],
    customerStats: { total: 0, active: 0, blocked: 0 },
    defaultRate: 0,
    topCustomers: [],
    revenueGrowth: 0,
  });

  useEffect(() => {
    if (store) {
      loadReportData();
    } else {
      setLoading(false);
    }
  }, [store]);

  const loadReportData = async () => {
    if (!store) return;

    try {
      const [salesRes, customersRes, installmentsRes, paymentsRes] = await Promise.all([
        supabase.from('sales').select('*').eq('store_id', store.id),
        supabase.from('customers').select('*').eq('store_id', store.id),
        supabase.from('installments').select('*').eq('store_id', store.id),
        supabase.from('payments').select('*').eq('store_id', store.id),
      ]);

      const sales = salesRes.data || [];
      const customers = customersRes.data || [];
      const installments = installmentsRes.data || [];
      const payments = paymentsRes.data || [];

      const last12Months = Array.from({ length: 12 }, (_, i) => {
        const date = new Date();
        date.setMonth(date.getMonth() - (11 - i));
        return {
          month: date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
          vendas: 0,
          receitas: 0,
        };
      });

      sales.forEach(sale => {
        const saleDate = new Date(sale.created_at);
        const monthIndex = last12Months.findIndex(m => {
          const date = new Date();
          date.setMonth(date.getMonth() - (11 - last12Months.indexOf(m)));
          return saleDate.getMonth() === date.getMonth() &&
                 saleDate.getFullYear() === date.getFullYear();
        });
        if (monthIndex !== -1) {
          last12Months[monthIndex].vendas += parseFloat(sale.total_amount);
        }
      });

      payments.forEach(payment => {
        const paymentDate = new Date(payment.payment_date);
        const monthIndex = last12Months.findIndex(m => {
          const date = new Date();
          date.setMonth(date.getMonth() - (11 - last12Months.indexOf(m)));
          return paymentDate.getMonth() === date.getMonth() &&
                 paymentDate.getFullYear() === date.getFullYear();
        });
        if (monthIndex !== -1) {
          last12Months[monthIndex].receitas += parseFloat(payment.amount);
        }
      });

      const overdueInstallments = installments.filter(i => i.status === 'overdue').length;
      const totalInstallments = installments.length;
      const defaultRate = totalInstallments > 0 ? (overdueInstallments / totalInstallments) * 100 : 0;

      const customerSales = new Map();
      sales.forEach(sale => {
        const current = customerSales.get(sale.customer_id) || 0;
        customerSales.set(sale.customer_id, current + parseFloat(sale.total_amount));
      });

      const topCustomers = Array.from(customerSales.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([customerId, amount]) => {
          const customer = customers.find(c => c.id === customerId);
          return {
            name: customer?.name || 'Desconhecido',
            amount,
          };
        });

      const lastMonthRevenue = last12Months[10]?.receitas || 0;
      const currentMonthRevenue = last12Months[11]?.receitas || 0;
      const revenueGrowth = lastMonthRevenue > 0
        ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
        : 0;

      setReportData({
        salesByMonth: last12Months,
        customerStats: {
          total: customers.length,
          active: customers.filter(c => c.status === 'active').length,
          blocked: customers.filter(c => c.status === 'blocked').length,
        },
        defaultRate,
        topCustomers,
        revenueGrowth,
      });
    } catch (error) {
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const csvData = reportData.salesByMonth
      .map((row: any) => `${row.month},${row.vendas},${row.receitas}`)
      .join('\n');

    const csv = `Mês,Vendas (R$),Receitas (R$)\n${csvData}`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Relatórios</h1>
          <p className="mt-1 text-gray-600">Análise detalhada do seu negócio</p>
        </div>
        <Button onClick={exportToCSV}>
          <FileDown className="h-5 w-5 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Clientes</p>
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {reportData.customerStats.total}
                </p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Clientes Ativos</p>
                <p className="mt-2 text-2xl font-bold text-green-600">
                  {reportData.customerStats.active}
                </p>
              </div>
              <div className="p-3 bg-green-50 rounded-full">
                <Users className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Taxa Inadimplência</p>
                <p className="mt-2 text-2xl font-bold text-red-600">
                  {reportData.defaultRate.toFixed(1)}%
                </p>
              </div>
              <div className="p-3 bg-red-50 rounded-full">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Crescimento</p>
                <p className={`mt-2 text-2xl font-bold ${reportData.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {reportData.revenueGrowth >= 0 ? '+' : ''}{reportData.revenueGrowth.toFixed(1)}%
                </p>
              </div>
              <div className={`p-3 ${reportData.revenueGrowth >= 0 ? 'bg-green-50' : 'bg-red-50'} rounded-full`}>
                <TrendingUp className={`h-6 w-6 ${reportData.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900">Vendas e Receitas (12 meses)</h3>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={reportData.salesByMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip
                formatter={(value: number) => formatCurrency(value)}
                labelStyle={{ color: '#000' }}
              />
              <Legend />
              <Line type="monotone" dataKey="vendas" stroke="#3b82f6" name="Vendas" strokeWidth={2} />
              <Line type="monotone" dataKey="receitas" stroke="#10b981" name="Receitas" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Top 5 Clientes</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reportData.topCustomers.map((customer: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                      {index + 1}
                    </div>
                    <p className="font-medium text-gray-900">{customer.name}</p>
                  </div>
                  <p className="text-lg font-bold text-blue-600">
                    {formatCurrency(customer.amount)}
                  </p>
                </div>
              ))}
              {reportData.topCustomers.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">Nenhum cliente encontrado</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Insights</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reportData.revenueGrowth > 10 && (
                <div className="flex items-start p-4 bg-green-50 border border-green-200 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-green-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-green-900">Crescimento Acelerado</h4>
                    <p className="text-sm text-green-700 mt-1">
                      Seu faturamento cresceu {reportData.revenueGrowth.toFixed(1)}% no último mês. Continue assim!
                    </p>
                  </div>
                </div>
              )}

              {reportData.defaultRate > 15 && (
                <div className="flex items-start p-4 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-red-900">Atenção: Alta Inadimplência</h4>
                    <p className="text-sm text-red-700 mt-1">
                      Sua taxa de inadimplência está em {reportData.defaultRate.toFixed(1)}%.
                      Considere entrar em contato com os clientes em atraso.
                    </p>
                  </div>
                </div>
              )}

              {reportData.customerStats.active > 50 && (
                <div className="flex items-start p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900">Base de Clientes Sólida</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Você tem {reportData.customerStats.active} clientes ativos.
                      Uma base sólida para crescer ainda mais!
                    </p>
                  </div>
                </div>
              )}

              {reportData.revenueGrowth < -10 && (
                <div className="flex items-start p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-orange-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-orange-900">Receita em Queda</h4>
                    <p className="text-sm text-orange-700 mt-1">
                      Seu faturamento caiu {Math.abs(reportData.revenueGrowth).toFixed(1)}% no último mês.
                      Revise suas estratégias de venda.
                    </p>
                  </div>
                </div>
              )}

              {reportData.defaultRate < 5 && reportData.customerStats.total > 10 && (
                <div className="flex items-start p-4 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-3 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-green-900">Excelente Gestão</h4>
                    <p className="text-sm text-green-700 mt-1">
                      Sua taxa de inadimplência é baixa ({reportData.defaultRate.toFixed(1)}%).
                      Você está gerenciando muito bem seu crediário!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
