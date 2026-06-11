import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import type { Installment, Sale, Customer, Store } from '../../types';
import Card, { CardContent } from '../../components/Card';
import Button from '../../components/Button';
import BookletModal from '../../components/BookletModal';
import PixPaymentModal from '../../components/PixPaymentModal';
import { CheckCircle, Clock, AlertCircle, DollarSign, Calendar, CreditCard, ArrowUpDown, Printer, Download, Handshake, QrCode } from 'lucide-react';
import { generateBookletPDF } from '../../services/pdfGenerator';

type SortBy = 'date-asc' | 'date-desc' | 'value-asc' | 'value-desc' | 'sale';

export default function CustomerInstallments() {
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [filteredInstallments, setFilteredInstallments] = useState<Installment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>('all');
  const [sortBy, setSortBy] = useState<SortBy>('date-asc');
  const [bookletModalOpen, setBookletModalOpen] = useState(false);
  const [selectedSaleForBooklet, setSelectedSaleForBooklet] = useState<{
    sale: Sale;
    customer: Customer;
    installments: Installment[];
    store: Store;
  } | null>(null);
  const [downloadingPDF, setDownloadingPDF] = useState<string | null>(null);
  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [selectedInstallmentForPix, setSelectedInstallmentForPix] = useState<any>(null);

  useEffect(() => {
    loadInstallments();
  }, []);

  useEffect(() => {
    let filtered = filter === 'all'
      ? [...installments]
      : installments.filter(i => i.status === filter);

    filtered = sortInstallments(filtered, sortBy);
    setFilteredInstallments(filtered);
  }, [filter, installments, sortBy]);

  const sortInstallments = (items: Installment[], sortType: SortBy): Installment[] => {
    const sorted = [...items];

    switch (sortType) {
      case 'date-asc':
        return sorted.sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
      case 'date-desc':
        return sorted.sort((a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime());
      case 'value-asc':
        return sorted.sort((a, b) => parseFloat(a.amount) - parseFloat(b.amount));
      case 'value-desc':
        return sorted.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
      case 'sale':
        return sorted.sort((a, b) =>
          (a.sale?.description || '').localeCompare(b.sale?.description || '')
        );
      default:
        return sorted;
    }
  };

  const loadInstallments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customerData } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customerData) return;

      await supabase.rpc('update_overdue_installments');

      const { data, error } = await supabase
        .from('installments')
        .select(`
          *,
          sale:sales(
            description,
            total_amount,
            created_at,
            store_id,
            store:stores(name)
          )
        `)
        .eq('customer_id', customerData.id)
        .order('due_date', { ascending: true });

      if (error) throw error;
      setInstallments(data || []);
      setFilteredInstallments(data || []);
    } catch (error) {
      console.error('Error loading installments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrintBooklet = async (saleId: string) => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error('Error getting user:', userError);
        throw new Error('Erro ao obter dados do usuário');
      }
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (customerError) {
        console.error('Error getting customer:', customerError);
        throw new Error('Erro ao buscar dados do cliente');
      }
      if (!customerData) {
        throw new Error('Cliente não encontrado');
      }

      const { data: saleWithStore, error: saleError } = await supabase
        .from('sales')
        .select('*, stores(*)')
        .eq('id', saleId)
        .maybeSingle();

      if (saleError) {
        console.error('Error getting sale:', saleError);
        throw new Error('Erro ao buscar dados da venda');
      }
      if (!saleWithStore) {
        throw new Error('Venda não encontrada');
      }
      if (!saleWithStore.stores) {
        throw new Error('Loja não encontrada');
      }

      const sale = { ...saleWithStore, stores: undefined };
      const storeData = saleWithStore.stores;

      const { data: saleInstallments, error: installmentsError } = await supabase
        .from('installments')
        .select('*')
        .eq('sale_id', saleId)
        .order('installment_number', { ascending: true });

      if (installmentsError) {
        console.error('Error getting installments:', installmentsError);
        throw new Error('Erro ao buscar parcelas');
      }
      if (!saleInstallments || saleInstallments.length === 0) {
        throw new Error('Nenhuma parcela encontrada para esta venda');
      }

      setSelectedSaleForBooklet({
        sale,
        customer: customerData,
        installments: saleInstallments,
        store: storeData,
      });
      setBookletModalOpen(true);
    } catch (error: any) {
      console.error('Error loading booklet data:', error);
      alert(error.message || 'Erro ao carregar dados do carnê');
    }
  };

  const handlePayWithPix = (installment: any) => {
    setSelectedInstallmentForPix(installment);
    setPixModalOpen(true);
  };

  const handleDownloadPDF = async (saleId: string) => {
    setDownloadingPDF(saleId);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) {
        console.error('Error getting user:', userError);
        throw new Error('Erro ao obter dados do usuário');
      }
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (customerError) {
        console.error('Error getting customer:', customerError);
        throw new Error('Erro ao buscar dados do cliente');
      }
      if (!customerData) {
        throw new Error('Cliente não encontrado');
      }

      const { data: saleWithStore, error: saleError } = await supabase
        .from('sales')
        .select('*, stores(*)')
        .eq('id', saleId)
        .maybeSingle();

      if (saleError) {
        console.error('Error getting sale:', saleError);
        throw new Error('Erro ao buscar dados da venda');
      }
      if (!saleWithStore) {
        throw new Error('Venda não encontrada');
      }
      if (!saleWithStore.stores) {
        throw new Error('Loja não encontrada');
      }

      const sale = { ...saleWithStore, stores: undefined };
      const storeData = saleWithStore.stores;

      const { data: saleInstallments, error: installmentsError } = await supabase
        .from('installments')
        .select('*')
        .eq('sale_id', saleId)
        .order('installment_number', { ascending: true });

      if (installmentsError) {
        console.error('Error getting installments:', installmentsError);
        throw new Error('Erro ao buscar parcelas');
      }
      if (!saleInstallments || saleInstallments.length === 0) {
        throw new Error('Nenhuma parcela encontrada para esta venda');
      }

      await generateBookletPDF({
        sale,
        customer: customerData,
        installments: saleInstallments,
        store: storeData,
      });
    } catch (error: any) {
      console.error('Error downloading PDF:', error);
      alert(error.message || 'Erro ao baixar PDF do carnê');
    } finally {
      setDownloadingPDF(null);
    }
  };

  const formatCurrency = (value: string | number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(typeof value === 'string' ? parseFloat(value) : value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      paid: {
        label: 'Pago',
        icon: <CheckCircle className="h-4 w-4" />,
        className: 'bg-green-100 text-green-800',
      },
      pending: {
        label: 'Pendente',
        icon: <Clock className="h-4 w-4" />,
        className: 'bg-blue-100 text-blue-800',
      },
      overdue: {
        label: 'Atrasado',
        icon: <AlertCircle className="h-4 w-4" />,
        className: 'bg-red-100 text-red-800',
      },
      cancelled: {
        label: 'Cancelado',
        icon: <AlertCircle className="h-4 w-4" />,
        className: 'bg-gray-100 text-gray-800',
      },
    };

    const badge = badges[status as keyof typeof badges] || badges.pending;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${badge.className}`}>
        {badge.icon}
        {badge.label}
      </span>
    );
  };

  const getFilterCount = (status: string) => {
    if (status === 'all') return installments.length;
    return installments.filter(i => i.status === status).length;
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Pagar Parcelas</h1>
        <p className="mt-1 text-gray-600">Gerencie seus pagamentos de forma fácil e rápida</p>
      </div>

      <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
        <CardContent>
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="rounded-full bg-green-100 p-2">
                <Download className="h-5 w-5 text-green-600" />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-green-900 mb-2">Carnê Digital com QR Code e Código de Barras</h3>
              <p className="text-sm text-green-700 mb-2">
                Agora você pode baixar o carnê completo em PDF com todas as parcelas, incluindo:
              </p>
              <ul className="text-sm text-green-600 space-y-1 ml-4">
                <li>• QR Code PIX para pagamento rápido</li>
                <li>• Código de barras para pagamento em bancos</li>
                <li>• Todas as informações de cada parcela</li>
                <li>• Documento pronto para imprimir ou salvar</li>
              </ul>
              <p className="text-xs text-green-600 mt-3 italic">
                Clique em "Baixar PDF" em qualquer parcela para gerar o carnê completo!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={filter === 'all' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter('all')}
          >
            Todas ({getFilterCount('all')})
          </Button>
          <Button
            variant={filter === 'pending' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter('pending')}
          >
            Pendentes ({getFilterCount('pending')})
          </Button>
          <Button
            variant={filter === 'paid' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter('paid')}
          >
            Pagas ({getFilterCount('paid')})
          </Button>
          <Button
            variant={filter === 'overdue' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setFilter('overdue')}
          >
            Atrasadas ({getFilterCount('overdue')})
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-700">Ordenar por:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortBy)}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          >
            <option value="date-asc">Data mais próxima</option>
            <option value="date-desc">Data mais distante</option>
            <option value="value-asc">Menor valor</option>
            <option value="value-desc">Maior valor</option>
            <option value="sale">Nome da compra</option>
          </select>
        </div>
      </div>

      {filteredInstallments.length === 0 ? (
        <Card>
          <CardContent>
            <div className="text-center py-12">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-900 font-medium mb-2">
                {filter === 'all' ? 'Você não tem parcelas no momento' : `Nenhuma parcela ${filter === 'paid' ? 'paga' : filter === 'pending' ? 'pendente' : 'atrasada'}`}
              </p>
              <p className="text-sm text-gray-500">
                {filter === 'all'
                  ? 'Suas parcelas aparecerão aqui quando você realizar compras'
                  : 'Tente selecionar outro filtro para ver suas parcelas'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredInstallments.map((installment) => (
            <Card key={installment.id} className="hover:shadow-lg transition-all duration-200 hover:scale-[1.01]">
              <CardContent>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {installment.sale?.description || 'Compra'}
                        </h3>
                        <p className="text-sm text-gray-600">
                          Parcela {installment.installment_number}
                        </p>
                      </div>
                      {getStatusBadge(installment.status)}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                      <div className="flex items-center gap-2 text-sm">
                        <DollarSign className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-gray-600">Valor</p>
                          <p className="font-semibold text-gray-900">
                            {formatCurrency(installment.amount)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-gray-600">Vencimento</p>
                          <p className="font-semibold text-gray-900">
                            {formatDate(installment.due_date)}
                          </p>
                        </div>
                      </div>

                      {installment.paid_date && (
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <div>
                            <p className="text-gray-600">Pago em</p>
                            <p className="font-semibold text-gray-900">
                              {formatDate(installment.paid_date)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {installment.payment_method && (
                      <div className="mt-3 text-sm text-gray-600">
                        Forma de pagamento: <span className="font-medium">{installment.payment_method.toUpperCase()}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    {installment.status === 'pending' && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handlePayWithPix(installment)}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <QrCode className="h-4 w-4 mr-1" />
                        Pagar com PIX
                      </Button>
                    )}
                    {installment.status === 'overdue' && (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handlePayWithPix(installment)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <QrCode className="h-4 w-4 mr-1" />
                          Pagar com PIX
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => window.location.href = '/customer/negotiations'}
                          className="bg-orange-600 hover:bg-orange-700"
                        >
                          <Handshake className="h-4 w-4 mr-1" />
                          Negociar
                        </Button>
                      </>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleDownloadPDF(installment.sale_id)}
                      disabled={downloadingPDF === installment.sale_id}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      {downloadingPDF === installment.sale_id ? 'Baixando...' : 'Baixar PDF'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handlePrintBooklet(installment.sale_id)}
                    >
                      <Printer className="h-4 w-4 mr-1" />
                      Ver Carnê
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedSaleForBooklet && (
        <BookletModal
          isOpen={bookletModalOpen}
          onClose={() => {
            setBookletModalOpen(false);
            setSelectedSaleForBooklet(null);
          }}
          sale={selectedSaleForBooklet.sale}
          customer={selectedSaleForBooklet.customer}
          installments={selectedSaleForBooklet.installments}
          store={selectedSaleForBooklet.store}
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
