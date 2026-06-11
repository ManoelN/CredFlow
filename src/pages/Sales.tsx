import { useState, useEffect, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Sale, Installment, Customer } from '../types';
import Card, { CardHeader, CardContent } from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import BookletModal from '../components/BookletModal';
import { Plus, DollarSign, Calendar, CheckCircle, AlertCircle, Clock, Link as LinkIcon, Printer, Search, Filter, QrCode } from 'lucide-react';
import PaymentModal from '../components/PaymentModal';
import PixPaymentModal from '../components/PixPaymentModal';

interface Product {
  id: string;
  name: string;
  description: string;
  sku: string;
  price: number;
  stock_quantity: number;
  min_stock_level: number;
  category: string;
}

export default function Sales() {
  const { store } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [filteredInstallments, setFilteredInstallments] = useState<Installment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedView, setSelectedView] = useState<'sales' | 'installments'>('installments');
  const [bookletModalOpen, setBookletModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [selectedInstallmentForPayment, setSelectedInstallmentForPayment] = useState<any>(null);
  const [selectedInstallmentForPix, setSelectedInstallmentForPix] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>('all');
  const [selectedSaleForBooklet, setSelectedSaleForBooklet] = useState<{
    sale: Sale;
    customer: Customer;
    installments: Installment[];
  } | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string>('');

  const [formData, setFormData] = useState({
    customer_id: '',
    total_amount: '',
    installments_count: '1',
    description: '',
    first_due_date: new Date().toISOString().split('T')[0],
    interest_rate: '0',
  });

  useEffect(() => {
    if (store) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [store]);

  useEffect(() => {
    let filtered = [...installments];

    if (statusFilter !== 'all') {
      filtered = filtered.filter(i => i.status === statusFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(i => {
        const customer = i.customer as any;
        return customer?.name?.toLowerCase().includes(searchTerm.toLowerCase());
      });
    }

    setFilteredInstallments(filtered);
  }, [installments, statusFilter, searchTerm]);

  useEffect(() => {
    if (!productSearchTerm) {
      setFilteredProducts([]);
      return;
    }

    const filtered = products.filter(p =>
      p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.sku?.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(productSearchTerm.toLowerCase())
    );

    setFilteredProducts(filtered.slice(0, 5));
  }, [productSearchTerm, products]);

  const loadData = async () => {
    if (!store) return;

    try {
      const [salesRes, installmentsRes, customersRes, settingsRes, productsRes] = await Promise.all([
        supabase
          .from('sales')
          .select('*, customer:customers(id, name)')
          .eq('store_id', store.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('installments')
          .select('*, customer:customers(id, name)')
          .eq('store_id', store.id)
          .order('due_date', { ascending: true }),
        supabase
          .from('customers')
          .select('id, name')
          .eq('store_id', store.id)
          .eq('status', 'active')
          .order('name'),
        supabase
          .from('store_settings')
          .select('*')
          .eq('store_id', store.id)
          .maybeSingle(),
        supabase
          .from('products')
          .select('*')
          .eq('store_id', store.id)
          .eq('is_active', true)
          .order('name'),
      ]);

      if (salesRes.error) throw salesRes.error;
      if (installmentsRes.error) throw installmentsRes.error;
      if (customersRes.error) throw customersRes.error;

      const installmentsData = installmentsRes.data || [];

      if (settingsRes.data?.enable_auto_late_fees) {
        const { applyLateFeesToInstallment } = await import('../services/lateFeesCalculator');

        for (const inst of installmentsData) {
          if (inst.status === 'overdue') {
            await applyLateFeesToInstallment(supabase, inst.id, store.id);
          }
        }

        const { data: updatedInstallments } = await supabase
          .from('installments')
          .select('*, customer:customers(id, name)')
          .eq('store_id', store.id)
          .order('due_date', { ascending: true });

        setInstallments(updatedInstallments || []);
      } else {
        setInstallments(installmentsData);
      }

      setSales(salesRes.data || []);
      setCustomers(customersRes.data || []);
      setProducts(productsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProduct = (product: Product) => {
    setFormData({
      ...formData,
      total_amount: product.price.toString(),
      description: product.name,
    });
    setSelectedProductId(product.id);
    setProductSearchTerm('');
    setShowProductSearch(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!store) return;

    try {
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .insert({
          store_id: store.id,
          customer_id: formData.customer_id,
          product_id: selectedProductId || null,
          total_amount: parseFloat(formData.total_amount),
          installments_count: parseInt(formData.installments_count),
          description: formData.description,
          status: 'active',
        })
        .select()
        .single();

      if (saleError) throw saleError;

      const totalAmount = parseFloat(formData.total_amount);
      const interestRate = parseFloat(formData.interest_rate) / 100;
      const totalWithInterest = totalAmount * (1 + interestRate);
      const installmentAmount = totalWithInterest / parseInt(formData.installments_count);
      const firstDueDate = new Date(formData.first_due_date);

      const installmentsToCreate = [];
      for (let i = 0; i < parseInt(formData.installments_count); i++) {
        const dueDate = new Date(firstDueDate);
        dueDate.setMonth(dueDate.getMonth() + i);

        installmentsToCreate.push({
          store_id: store.id,
          sale_id: sale.id,
          customer_id: formData.customer_id,
          installment_number: i + 1,
          amount: installmentAmount,
          due_date: dueDate.toISOString().split('T')[0],
          status: 'pending',
        });
      }

      const { error: installmentsError } = await supabase
        .from('installments')
        .insert(installmentsToCreate);

      if (installmentsError) throw installmentsError;

      await loadData();
      setIsModalOpen(false);
      setFormData({
        customer_id: '',
        total_amount: '',
        installments_count: '1',
        description: '',
        first_due_date: new Date().toISOString().split('T')[0],
        interest_rate: '0',
      });
    } catch (error) {
      console.error('Error creating sale:', error);
      alert('Erro ao criar venda');
    }
  };

  const handleMarkAsPaid = async (installmentId: string) => {
    try {
      const installment = installments.find(i => i.id === installmentId);
      if (!installment) return;

      const { error: installmentError } = await supabase
        .from('installments')
        .update({
          status: 'paid',
          paid_date: new Date().toISOString().split('T')[0],
          payment_method: 'cash',
        })
        .eq('id', installmentId);

      if (installmentError) throw installmentError;

      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          store_id: store!.id,
          installment_id: installmentId,
          amount: installment.amount,
          payment_method: 'cash',
          payment_date: new Date().toISOString(),
        });

      if (paymentError) throw paymentError;

      await loadData();
    } catch (error) {
      console.error('Error marking as paid:', error);
      alert('Erro ao marcar como paga');
    }
  };

  const handleGeneratePixQRCode = async (installment: any) => {
    try {
      const { data: installmentData, error } = await supabase
        .from('installments')
        .select(`
          id,
          installment_number,
          amount,
          due_date,
          sale:sales(
            store_id,
            store:stores(name)
          )
        `)
        .eq('id', installment.id)
        .single();

      if (error) throw error;

      if (!installmentData) {
        alert('Erro ao carregar dados da parcela');
        return;
      }

      setSelectedInstallmentForPix(installmentData);
      setPixModalOpen(true);
    } catch (error) {
      console.error('Error loading installment for PIX:', error);
      alert('Erro ao gerar QR Code PIX');
    }
  };

  const handlePrintBooklet = async (saleId: string) => {
    try {
      const sale = sales.find(s => s.id === saleId);
      if (!sale) return;

      const { data: saleInstallments, error: installmentsError } = await supabase
        .from('installments')
        .select('*')
        .eq('sale_id', saleId)
        .order('installment_number', { ascending: true });

      if (installmentsError) throw installmentsError;

      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', sale.customer_id)
        .single();

      if (customerError) throw customerError;

      setSelectedSaleForBooklet({
        sale,
        customer,
        installments: saleInstallments || [],
      });
      setBookletModalOpen(true);
    } catch (error) {
      console.error('Error loading booklet data:', error);
      alert('Erro ao carregar dados do carnê');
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

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-blue-100 text-blue-800',
      paid: 'bg-green-100 text-green-800',
      overdue: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    const labels = {
      pending: 'Pendente',
      paid: 'Paga',
      overdue: 'Atrasada',
      cancelled: 'Cancelada',
    };
    const icons = {
      pending: <Clock className="h-3 w-3 mr-1" />,
      paid: <CheckCircle className="h-3 w-3 mr-1" />,
      overdue: <AlertCircle className="h-3 w-3 mr-1" />,
      cancelled: <AlertCircle className="h-3 w-3 mr-1" />,
    };

    return (
      <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${styles[status as keyof typeof styles]}`}>
        {icons[status as keyof typeof icons]}
        {labels[status as keyof typeof labels]}
      </span>
    );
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Vendas e Parcelas</h1>
          <p className="mt-1 text-gray-600">Gerencie suas vendas parceladas</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="h-5 w-5 mr-2" />
          Nova Venda
        </Button>
      </div>

      <div className="flex space-x-4 border-b border-gray-200">
        <button
          onClick={() => setSelectedView('installments')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            selectedView === 'installments'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Parcelas
        </button>
        <button
          onClick={() => setSelectedView('sales')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${
            selectedView === 'sales'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Vendas
        </button>
      </div>

      {selectedView === 'installments' && (
        <div className="space-y-4">
          <Card>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Buscar por cliente..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="h-5 w-5 text-gray-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">Todos os Status</option>
                    <option value="pending">Pendente</option>
                    <option value="paid">Pago</option>
                    <option value="overdue">Atrasado</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {filteredInstallments.map((installment) => (
            <Card key={installment.id}>
              <CardContent>
                <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-3 md:space-y-0">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {installment.customer?.name}
                      </h3>
                      {getStatusBadge(installment.status)}
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <p>Parcela {installment.installment_number}</p>
                        <span className="font-semibold text-gray-900">{formatCurrency(parseFloat(installment.amount))}</span>
                      </div>
                      {installment.late_fee > 0 && (
                        <p className="text-red-600 text-xs">
                          Multa: {formatCurrency(installment.late_fee)} | Juros: {formatCurrency(installment.interest || 0)}
                        </p>
                      )}
                      <p className="flex items-center">
                        <Calendar className="h-4 w-4 mr-1" />
                        Vencimento: {formatDate(installment.due_date)}
                      </p>
                      {installment.paid_date && (
                        <p className="text-green-600">
                          Pago em: {formatDate(installment.paid_date)}
                        </p>
                      )}
                    </div>
                  </div>

                  {(installment.status === 'pending' || installment.status === 'overdue') && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => {
                          setSelectedInstallmentForPayment(installment);
                          setPaymentModalOpen(true);
                        }}
                      >
                        <DollarSign className="h-4 w-4 mr-1" />
                        Registrar Pagamento
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleGeneratePixQRCode(installment)}
                      >
                        <QrCode className="h-4 w-4 mr-1" />
                        Gerar QR Code PIX
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          {filteredInstallments.length === 0 && (
            <Card>
              <CardContent>
                <div className="text-center py-12">
                  <p className="text-gray-500">
                    {searchTerm || statusFilter !== 'all'
                      ? 'Nenhuma parcela encontrada com os filtros aplicados'
                      : 'Nenhuma parcela encontrada'}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {selectedView === 'sales' && (
        <div className="space-y-4">
          {sales.map((sale) => (
            <Card key={sale.id}>
              <CardContent>
                <div className="flex flex-col md:flex-row md:items-start md:justify-between space-y-3 md:space-y-0">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {sale.customer?.name}
                      </h3>
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-gray-600">
                      <p className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1" />
                        Total: {formatCurrency(sale.total_amount)} em {sale.installments_count}x
                      </p>
                      {sale.description && <p>{sale.description}</p>}
                      <p className="text-xs text-gray-500">
                        Criada em: {formatDate(sale.created_at)}
                      </p>
                    </div>
                  </div>
                  <div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handlePrintBooklet(sale.id)}
                    >
                      <Printer className="h-4 w-4 mr-1" />
                      Imprimir Carnê
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {sales.length === 0 && (
            <Card>
              <CardContent>
                <div className="text-center py-12">
                  <p className="text-gray-500">Nenhuma venda encontrada</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nova Venda Parcelada"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Cliente <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.customer_id}
              onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Selecione um cliente</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Buscar Produto (opcional)
            </label>
            <div className="relative">
              <Input
                placeholder="Digite para buscar produtos do catálogo..."
                value={productSearchTerm}
                onChange={(e) => {
                  setProductSearchTerm(e.target.value);
                  setShowProductSearch(true);
                }}
                onFocus={() => setShowProductSearch(true)}
              />
              {showProductSearch && filteredProducts.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleSelectProduct(product)}
                      className="w-full px-4 py-3 hover:bg-gray-50 text-left border-b border-gray-100 last:border-0"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{product.name}</div>
                          {product.description && (
                            <div className="text-sm text-gray-500 truncate">{product.description}</div>
                          )}
                          <div className="text-sm text-gray-600 mt-1">
                            <span className="font-semibold">R$ {product.price.toFixed(2)}</span>
                            {product.sku && <span className="ml-2 text-gray-400">SKU: {product.sku}</span>}
                          </div>
                        </div>
                        <div className="ml-3">
                          {product.stock_quantity === 0 ? (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Sem estoque
                            </span>
                          ) : product.stock_quantity <= product.min_stock_level ? (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              {product.stock_quantity} un.
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              {product.stock_quantity} un.
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {selectedProductId && (
              <div className="mt-2 text-sm text-green-600 flex items-center">
                <CheckCircle className="h-4 w-4 mr-1" />
                Produto selecionado do catálogo
              </div>
            )}
          </div>

          <Input
            label="Valor Total"
            type="number"
            step="0.01"
            value={formData.total_amount}
            onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
            required
          />

          <Input
            label="Taxa de Juros (%)"
            type="number"
            step="0.01"
            min="0"
            value={formData.interest_rate}
            onChange={(e) => setFormData({ ...formData, interest_rate: e.target.value })}
          />

          <Input
            label="Número de Parcelas"
            type="number"
            min="1"
            value={formData.installments_count}
            onChange={(e) => setFormData({ ...formData, installments_count: e.target.value })}
            required
          />

          <Input
            label="Data do Primeiro Vencimento"
            type="date"
            value={formData.first_due_date}
            onChange={(e) => setFormData({ ...formData, first_due_date: e.target.value })}
            required
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Descreva o produto/serviço..."
            />
          </div>

          {formData.total_amount && formData.installments_count && (
            <div className="bg-blue-50 p-4 rounded-lg space-y-1">
              <p className="text-sm text-blue-900">
                <strong>Valor original:</strong>{' '}
                {formatCurrency(parseFloat(formData.total_amount))}
              </p>
              {parseFloat(formData.interest_rate) > 0 && (
                <>
                  <p className="text-sm text-blue-900">
                    <strong>Juros ({formData.interest_rate}%):</strong>{' '}
                    {formatCurrency(parseFloat(formData.total_amount) * (parseFloat(formData.interest_rate) / 100))}
                  </p>
                  <p className="text-sm text-blue-900">
                    <strong>Total com juros:</strong>{' '}
                    {formatCurrency(parseFloat(formData.total_amount) * (1 + parseFloat(formData.interest_rate) / 100))}
                  </p>
                </>
              )}
              <p className="text-sm text-blue-900 font-bold">
                <strong>Valor de cada parcela:</strong>{' '}
                {formatCurrency(
                  (parseFloat(formData.total_amount) * (1 + parseFloat(formData.interest_rate) / 100)) /
                  parseInt(formData.installments_count)
                )}
              </p>
            </div>
          )}

          <div className="flex space-x-3">
            <Button type="submit" fullWidth>
              Criar Venda
            </Button>
            <Button type="button" variant="secondary" fullWidth onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      </Modal>

      {selectedSaleForBooklet && store && (
        <BookletModal
          isOpen={bookletModalOpen}
          onClose={() => {
            setBookletModalOpen(false);
            setSelectedSaleForBooklet(null);
          }}
          sale={selectedSaleForBooklet.sale}
          customer={selectedSaleForBooklet.customer}
          installments={selectedSaleForBooklet.installments}
          store={store}
        />
      )}

      {selectedInstallmentForPayment && (
        <PaymentModal
          isOpen={paymentModalOpen}
          onClose={() => {
            setPaymentModalOpen(false);
            setSelectedInstallmentForPayment(null);
          }}
          installment={selectedInstallmentForPayment}
          onPaymentSuccess={() => {
            loadData();
          }}
        />
      )}

      {selectedInstallmentForPix && (
        <PixPaymentModal
          isOpen={pixModalOpen}
          onClose={() => {
            setPixModalOpen(false);
            setSelectedInstallmentForPix(null);
          }}
          installment={selectedInstallmentForPix}
        />
      )}
    </div>
  );
}
