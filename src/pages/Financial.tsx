import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Expense, Payment } from '../types';
import Card, { CardHeader, CardContent } from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import DelinquencyTab from '../components/DelinquencyTab';
import { Plus, TrendingUp, TrendingDown, DollarSign, Calendar, Trash2 } from 'lucide-react';

export default function Financial() {
  const { store } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [activeTab, setActiveTab] = useState<'cashflow' | 'delinquency'>('cashflow');

  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    expense_date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
  });

  useEffect(() => {
    if (store) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [store, selectedPeriod]);

  const getDateRange = () => {
    const now = new Date();
    let startDate = new Date();

    switch (selectedPeriod) {
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'quarter':
        startDate.setMonth(now.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    return { startDate: startDate.toISOString(), endDate: now.toISOString() };
  };

  const loadData = async () => {
    if (!store) return;

    try {
      const { startDate, endDate } = getDateRange();

      const [expensesRes, paymentsRes] = await Promise.all([
        supabase
          .from('expenses')
          .select('id, description, amount, category, expense_date, notes')
          .eq('store_id', store.id)
          .gte('expense_date', startDate.split('T')[0])
          .lte('expense_date', endDate.split('T')[0])
          .order('expense_date', { ascending: false }),
        supabase
          .from('payments')
          .select('id, amount, payment_method, payment_date')
          .eq('store_id', store.id)
          .gte('payment_date', startDate)
          .lte('payment_date', endDate)
          .order('payment_date', { ascending: false }),
      ]);

      if (expensesRes.error) throw expensesRes.error;
      if (paymentsRes.error) throw paymentsRes.error;

      const expensesData = expensesRes.data || [];
      const paymentsData = paymentsRes.data || [];

      setExpenses(expensesData);
      setPayments(paymentsData);

      const totalIncome = paymentsData.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      const totalExpenses = expensesData.reduce((sum, e) => sum + parseFloat(e.amount), 0);

      setSummary({
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
      });
    } catch (error) {
      console.error('Error loading financial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!store) return;

    try {
      const { error } = await supabase
        .from('expenses')
        .insert({
          store_id: store.id,
          description: formData.description,
          amount: parseFloat(formData.amount),
          category: formData.category,
          expense_date: formData.expense_date,
          notes: formData.notes,
        });

      if (error) throw error;

      await loadData();
      setIsModalOpen(false);
      setFormData({
        description: '',
        amount: '',
        category: '',
        expense_date: new Date().toISOString().split('T')[0],
        notes: '',
      });
    } catch (error) {
      console.error('Error creating expense:', error);
      alert('Erro ao criar despesa');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta despesa?')) return;

    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadData();
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('Erro ao excluir despesa');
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
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Financeiro</h1>
          <p className="mt-1 text-gray-600">Controle seu fluxo de caixa e inadimplência</p>
        </div>
        {activeTab === 'cashflow' && (
          <div className="flex space-x-3">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="month">Último mês</option>
              <option value="quarter">Últimos 3 meses</option>
              <option value="year">Último ano</option>
            </select>
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus className="h-5 w-5 mr-2" />
              Nova Despesa
            </Button>
          </div>
        )}
      </div>

      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('cashflow')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'cashflow'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Fluxo de Caixa
          </button>
          <button
            onClick={() => setActiveTab('delinquency')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'delinquency'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Inadimplência
          </button>
        </nav>
      </div>

      {activeTab === 'delinquency' && store && (
        <DelinquencyTab storeId={store.id} />
      )}

      {activeTab === 'cashflow' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-green-200 bg-green-50">
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">Receitas</p>
                <p className="mt-2 text-2xl font-bold text-green-900">
                  {formatCurrency(summary.totalIncome)}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50">
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-800">Despesas</p>
                <p className="mt-2 text-2xl font-bold text-red-900">
                  {formatCurrency(summary.totalExpenses)}
                </p>
              </div>
              <div className="p-3 bg-red-100 rounded-full">
                <TrendingDown className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-${summary.balance >= 0 ? 'blue' : 'orange'}-200 bg-${summary.balance >= 0 ? 'blue' : 'orange'}-50`}>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-800">Saldo</p>
                <p className={`mt-2 text-2xl font-bold ${summary.balance >= 0 ? 'text-blue-900' : 'text-orange-900'}`}>
                  {formatCurrency(summary.balance)}
                </p>
              </div>
              <div className={`p-3 bg-${summary.balance >= 0 ? 'blue' : 'orange'}-100 rounded-full`}>
                <DollarSign className={`h-6 w-6 text-${summary.balance >= 0 ? 'blue' : 'orange'}-600`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Receitas</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {payments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Pagamento recebido</p>
                    <p className="text-sm text-gray-600 flex items-center mt-1">
                      <Calendar className="h-3 w-3 mr-1" />
                      {formatDate(payment.payment_date)}
                    </p>
                  </div>
                  <p className="text-lg font-bold text-green-600">
                    {formatCurrency(parseFloat(payment.amount))}
                  </p>
                </div>
              ))}
              {payments.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">Nenhuma receita no período</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900">Despesas</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {expenses.map((expense) => (
                <div key={expense.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{expense.description}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <p className="text-sm text-gray-600 flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {formatDate(expense.expense_date)}
                      </p>
                      {expense.category && (
                        <span className="text-xs bg-gray-200 px-2 py-0.5 rounded">
                          {expense.category}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <p className="text-lg font-bold text-red-600">
                      {formatCurrency(parseFloat(expense.amount))}
                    </p>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteExpense(expense.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {expenses.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">Nenhuma despesa no período</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nova Despesa"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Descrição"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            required
            placeholder="Ex: Aluguel, Energia, Fornecedor..."
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Valor"
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              required
            />

            <Input
              label="Data"
              type="date"
              value={formData.expense_date}
              onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
              required
            />
          </div>

          <Input
            label="Categoria"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="Ex: Operacional, Marketing, Impostos..."
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Informações adicionais..."
            />
          </div>

          <div className="flex space-x-3">
            <Button type="submit" fullWidth>
              Criar Despesa
            </Button>
            <Button type="button" variant="secondary" fullWidth onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>
        </>
      )}
    </div>
  );
}
