import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Card, { CardHeader, CardContent } from '../components/Card';
import { Receipt, CheckCircle, Clock, XCircle, ArrowUpRight, Filter } from 'lucide-react';

interface Transaction {
  id: string;
  installment_id: string;
  gateway_type: string;
  transaction_id: string;
  payment_method: string;
  amount: number;
  fee_amount: number;
  net_amount: number;
  status: 'pending' | 'processing' | 'paid' | 'failed' | 'refunded' | 'cancelled';
  payment_url: string | null;
  paid_at: string | null;
  created_at: string;
  customer_name?: string;
  sale_description?: string;
}

export default function Transactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: storeData } = await supabase
        .from('stores')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (!storeData) return;

      const { data, error } = await supabase
        .from('payment_transactions')
        .select(`
          *,
          installments (
            customers (name),
            sales (description)
          )
        `)
        .eq('store_id', storeData.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = data?.map((t: any) => ({
        ...t,
        customer_name: t.installments?.customers?.name || 'N/A',
        sale_description: t.installments?.sales?.description || 'N/A',
      })) || [];

      setTransactions(formattedData);
    } catch (error) {
      console.error('Error loading transactions:', error);
      alert('Erro ao carregar transações');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: { [key: string]: { color: string; icon: any; label: string } } = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'Pendente' },
      processing: { color: 'bg-blue-100 text-blue-800', icon: Clock, label: 'Processando' },
      paid: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Pago' },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Falhou' },
      refunded: { color: 'bg-purple-100 text-purple-800', icon: ArrowUpRight, label: 'Reembolsado' },
      cancelled: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Cancelado' },
    };

    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        <Icon className="h-3 w-3 mr-1" />
        {badge.label}
      </span>
    );
  };

  const getGatewayName = (type: string) => {
    const names: { [key: string]: string } = {
      mercadopago: 'Mercado Pago',
      stripe: 'Stripe',
      pagseguro: 'PagSeguro',
      asaas: 'Asaas',
      pix: 'PIX Manual',
      cash: 'Dinheiro'
    };
    return names[type] || type;
  };

  const getPaymentMethodName = (method: string) => {
    const methods: { [key: string]: string } = {
      pix: 'PIX',
      credit_card: 'Cartão de Crédito',
      debit_card: 'Cartão de Débito',
      boleto: 'Boleto',
      cash: 'Dinheiro'
    };
    return methods[method] || method;
  };

  const filteredTransactions = transactions.filter(t => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  const totalAmount = filteredTransactions.reduce((sum, t) => sum + Number(t.amount), 0);
  const totalFees = filteredTransactions.reduce((sum, t) => sum + Number(t.fee_amount), 0);
  const totalNet = filteredTransactions.reduce((sum, t) => sum + Number(t.net_amount), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Transações</h1>
        <p className="mt-1 text-gray-600">Histórico de pagamentos online</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="py-4">
            <div className="text-sm text-gray-600">Total Transacionado</div>
            <div className="text-2xl font-bold text-gray-900">
              R$ {totalAmount.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="text-sm text-gray-600">Total em Taxas</div>
            <div className="text-2xl font-bold text-red-600">
              - R$ {totalFees.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="py-4">
            <div className="text-sm text-gray-600">Valor Líquido Recebido</div>
            <div className="text-2xl font-bold text-green-600">
              R$ {totalNet.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader
          icon={<Receipt className="h-5 w-5" />}
          title="Histórico de Transações"
          subtitle="Acompanhe todos os pagamentos processados"
        />
        <CardContent>
          <div className="mb-4 flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Todas</option>
              <option value="paid">Pagas</option>
              <option value="pending">Pendentes</option>
              <option value="processing">Processando</option>
              <option value="failed">Falhas</option>
              <option value="cancelled">Canceladas</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Gateway
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Método
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Valor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Taxa
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Líquido
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID Transação
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-gray-500">
                      <Receipt className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p>Nenhuma transação encontrada</p>
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((transaction) => (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {new Date(transaction.created_at).toLocaleDateString('pt-BR')}
                        <div className="text-xs text-gray-500">
                          {new Date(transaction.created_at).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        <div className="font-medium">{transaction.customer_name}</div>
                        <div className="text-xs text-gray-500">{transaction.sale_description}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {getGatewayName(transaction.gateway_type)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {getPaymentMethodName(transaction.payment_method)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                        R$ {Number(transaction.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-red-600">
                        {transaction.fee_amount > 0 ? `-R$ ${Number(transaction.fee_amount).toFixed(2)}` : '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-green-600">
                        R$ {Number(transaction.net_amount || transaction.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm">
                        {getStatusBadge(transaction.status)}
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-500">
                        {transaction.transaction_id ? (
                          <div className="max-w-[150px] truncate" title={transaction.transaction_id}>
                            {transaction.transaction_id}
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredTransactions.length > 0 && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Total de Transações:</span>{' '}
                  <span className="font-semibold text-gray-900">{filteredTransactions.length}</span>
                </div>
                <div>
                  <span className="text-gray-600">Valor Bruto:</span>{' '}
                  <span className="font-semibold text-gray-900">R$ {totalAmount.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-gray-600">Valor Líquido:</span>{' '}
                  <span className="font-semibold text-green-600">R$ {totalNet.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
