import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import type { Sale, Installment } from '../../types';
import Card, { CardContent } from '../../components/Card';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { ShoppingCart, Calendar, Package, CreditCard, ChevronDown, ChevronUp, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface SaleWithStore extends Sale {
  store: {
    name: string;
  };
}

type SaleInstallment = Installment;

export default function CustomerPurchases() {
  const [sales, setSales] = useState<SaleWithStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSale, setExpandedSale] = useState<string | null>(null);
  const [selectedSaleInstallments, setSelectedSaleInstallments] = useState<SaleInstallment[]>([]);
  const [installmentsModalOpen, setInstallmentsModalOpen] = useState(false);
  const [selectedSaleDetails, setSelectedSaleDetails] = useState<SaleWithStore | null>(null);

  useEffect(() => {
    loadSales();
  }, []);

  const loadSales = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customerData } = await supabase
        .from('customers')
        .select('id, store_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customerData) return;

      const { data: salesData, error } = await supabase
        .from('sales')
        .select(`
          *,
          store:stores(name)
        `)
        .eq('customer_id', customerData.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSales(salesData || []);
    } catch (error) {
      console.error('Error loading sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSaleInstallments = async (saleId: string) => {
    try {
      const { data, error } = await supabase
        .from('installments')
        .select('*')
        .eq('sale_id', saleId)
        .order('installment_number', { ascending: true });

      if (error) throw error;

      setSelectedSaleInstallments(data || []);
    } catch (error) {
      console.error('Error loading installments:', error);
    }
  };

  const handleViewInstallments = async (sale: Sale) => {
    setSelectedSaleDetails(sale);
    await loadSaleInstallments(sale.id);
    setInstallmentsModalOpen(true);
  };

  const toggleExpand = (saleId: string) => {
    setExpandedSale(expandedSale === saleId ? null : saleId);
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

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    const labels = {
      active: 'Ativa',
      completed: 'Concluída',
      cancelled: 'Cancelada',
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status as keyof typeof labels] || status}
      </span>
    );
  };

  const getInstallmentStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'overdue':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getInstallmentStatusLabel = (status: string) => {
    const labels = {
      pending: 'Pendente',
      paid: 'Paga',
      overdue: 'Atrasada',
      cancelled: 'Cancelada',
    };
    return labels[status as keyof typeof labels] || status;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 text-sm">Carregando suas compras...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Minhas Compras</h1>
        <p className="mt-1 text-gray-600">Visualize todas as suas compras realizadas</p>
      </div>

      {sales.length === 0 ? (
        <Card>
          <CardContent>
            <div className="text-center py-12">
              <div className="inline-block p-4 bg-blue-50 rounded-full mb-4">
                <ShoppingCart className="h-12 w-12 text-blue-400" />
              </div>
              <p className="text-gray-900 font-medium text-lg mb-2">Nenhuma compra realizada ainda</p>
              <p className="text-gray-600 text-sm">
                Suas compras aparecerão aqui assim que você começar a utilizar nossos serviços
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sales.map((sale) => (
            <Card key={sale.id} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.01]">
              <CardContent>
                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Package className="h-5 w-5 text-blue-600" />
                        <h3 className="text-lg font-semibold text-gray-900">
                          {sale.description || 'Compra sem descrição'}
                        </h3>
                        {getStatusBadge(sale.status)}
                      </div>

                      <div className="space-y-2 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>Data da compra: {formatDate(sale.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ShoppingCart className="h-4 w-4" />
                          <span>Loja: {sale.store?.name || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Valor Total</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(parseFloat(sale.total_amount.toString()))}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-600">
                          {sale.installments_count}x de {formatCurrency(parseFloat(sale.total_amount.toString()) / sale.installments_count)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-200">
                    <Button
                      size="sm"
                      onClick={() => handleViewInstallments(sale)}
                    >
                      <CreditCard className="h-4 w-4 mr-1" />
                      Ver Parcelas
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => toggleExpand(sale.id)}
                    >
                      {expandedSale === sale.id ? (
                        <>
                          <ChevronUp className="h-4 w-4 mr-1" />
                          Ocultar Detalhes
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4 mr-1" />
                          Mais Detalhes
                        </>
                      )}
                    </Button>
                  </div>

                  {expandedSale === sale.id && (
                    <div className="pt-4 border-t border-gray-200 space-y-3">
                      <h4 className="font-semibold text-gray-900">Detalhes da Compra</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-700">ID da Compra:</span>
                          <p className="text-gray-600 font-mono text-xs mt-1">{sale.id}</p>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Número de Parcelas:</span>
                          <p className="text-gray-600 mt-1">{sale.installments_count} parcelas</p>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Status:</span>
                          <p className="text-gray-600 mt-1">{sale.status === 'active' ? 'Em andamento' : sale.status === 'completed' ? 'Finalizada' : 'Cancelada'}</p>
                        </div>
                        <div>
                          <span className="font-medium text-gray-700">Data de Criação:</span>
                          <p className="text-gray-600 mt-1">{formatDate(sale.created_at)}</p>
                        </div>
                      </div>
                      {sale.description && (
                        <div>
                          <span className="font-medium text-gray-700">Descrição:</span>
                          <p className="text-gray-600 mt-1">{sale.description}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={installmentsModalOpen}
        onClose={() => {
          setInstallmentsModalOpen(false);
          setSelectedSaleDetails(null);
          setSelectedSaleInstallments([]);
        }}
        title="Parcelas da Compra"
      >
        {selectedSaleDetails && (
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-2">{selectedSaleDetails.description || 'Compra'}</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Valor Total:</span>
                  <p className="font-semibold text-gray-900">{formatCurrency(parseFloat(selectedSaleDetails.total_amount.toString()))}</p>
                </div>
                <div>
                  <span className="text-gray-600">Total de Parcelas:</span>
                  <p className="font-semibold text-gray-900">{selectedSaleDetails.installments_count}x</p>
                </div>
              </div>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {selectedSaleInstallments.map((installment) => (
                <div
                  key={installment.id}
                  className={`p-4 rounded-lg border ${
                    installment.status === 'paid'
                      ? 'bg-green-50 border-green-200'
                      : installment.status === 'overdue'
                      ? 'bg-red-50 border-red-200'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getInstallmentStatusIcon(installment.status)}
                      <span className="font-semibold text-gray-900">
                        Parcela {installment.installment_number}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        installment.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : installment.status === 'overdue'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {getInstallmentStatusLabel(installment.status)}
                      </span>
                    </div>
                    <span className="font-bold text-gray-900">
                      {formatCurrency(parseFloat(installment.amount.toString()))}
                    </span>
                  </div>

                  {(installment.late_fee > 0 || installment.interest > 0) && (
                    <div className="text-xs text-red-600 mb-2">
                      {installment.late_fee > 0 && <span>Multa: {formatCurrency(installment.late_fee)}</span>}
                      {installment.interest > 0 && <span className="ml-2">Juros: {formatCurrency(installment.interest)}</span>}
                    </div>
                  )}

                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Vencimento:</span>
                      <span className="font-medium">{formatDate(installment.due_date)}</span>
                    </div>
                    {installment.paid_date && (
                      <div className="flex items-center justify-between text-green-700">
                        <span>Pago em:</span>
                        <span className="font-medium">{formatDate(installment.paid_date)}</span>
                      </div>
                    )}
                    {installment.payment_method && (
                      <div className="flex items-center justify-between">
                        <span>Forma de pagamento:</span>
                        <span className="font-medium capitalize">{installment.payment_method}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-gray-200">
              <Button
                variant="secondary"
                fullWidth
                onClick={() => setInstallmentsModalOpen(false)}
              >
                Fechar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
