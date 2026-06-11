import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import type { Installment } from '../../types';
import Card, { CardContent } from '../../components/Card';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import Input from '../../components/Input';
import { HandshakeIcon, DollarSign, Clock, CheckCircle, XCircle, AlertCircle, Send, RefreshCw, CreditCard, Banknote } from 'lucide-react';

interface PaymentMethod {
  method: string;
  label: string;
  available: boolean;
}

interface Negotiation {
  id: string;
  total_debt_amount: number;
  proposed_amount: number;
  proposed_installments: number;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  customer_notes: string;
  store_notes: string | null;
  created_at: string;
  responded_at: string | null;
  expires_at: string | null;
  available_payment_methods: PaymentMethod[] | null;
  store: {
    name: string;
  };
}

export default function CustomerNegotiations() {
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [overdueInstallments, setOverdueInstallments] = useState<Installment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewNegotiationModal, setShowNewNegotiationModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    proposedAmount: '',
    proposedInstallments: '3',
    customerNotes: '',
  });
  const [currentTime, setCurrentTime] = useState(new Date().getTime());

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const hasAcceptedWithExpiry = negotiations.some(
      n => n.status === 'accepted' && n.expires_at
    );

    if (hasAcceptedWithExpiry) {
      const interval = setInterval(() => {
        setCurrentTime(new Date().getTime());
      }, 60000);

      return () => clearInterval(interval);
    }
  }, [negotiations]);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customerData } = await supabase
        .from('customers')
        .select('id, store_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customerData) return;

      const { data: installmentsData } = await supabase
        .from('installments')
        .select(`
          *,
          sale:sales(*)
        `)
        .eq('customer_id', customerData.id)
        .in('status', ['overdue'])
        .order('due_date', { ascending: true });

      const validInstallments = (installmentsData || []).filter(
        (inst: any) => inst.status === 'overdue'
      ) as Installment[];

      setOverdueInstallments(validInstallments);

      const { data: negotiationsData } = await supabase
        .from('debt_negotiations')
        .select(`
          *,
          store:stores(name)
        `)
        .eq('customer_id', customerData.id)
        .order('created_at', { ascending: false });

      setNegotiations(negotiationsData || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNegotiation = async () => {
    if (!formData.proposedAmount || !formData.customerNotes) {
      alert('Por favor, preencha todos os campos obrigatórios');
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: customerData } = await supabase
        .from('customers')
        .select('id, store_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!customerData) return;

      const { data: existingNegotiation } = await supabase
        .from('debt_negotiations')
        .select('id, status')
        .eq('customer_id', customerData.id)
        .eq('status', 'pending')
        .maybeSingle();

      if (existingNegotiation) {
        alert('Você já possui uma negociação pendente. Aguarde a resposta da loja antes de enviar uma nova proposta.');
        setShowNewNegotiationModal(false);
        return;
      }

      const totalDebt = overdueInstallments.reduce((sum, inst) => sum + parseFloat(inst.amount.toString()), 0);

      const { error } = await supabase
        .from('debt_negotiations')
        .insert({
          store_id: customerData.store_id,
          customer_id: customerData.id,
          total_debt_amount: totalDebt,
          proposed_amount: parseFloat(formData.proposedAmount),
          proposed_installments: parseInt(formData.proposedInstallments),
          customer_notes: formData.customerNotes,
          status: 'pending',
        });

      if (error) throw error;

      alert('Proposta de negociação enviada com sucesso! Aguarde o retorno da loja.');
      setShowNewNegotiationModal(false);
      setFormData({ proposedAmount: '', proposedInstallments: '3', customerNotes: '' });
      loadData();
    } catch (error) {
      console.error('Error submitting negotiation:', error);
      alert('Erro ao enviar proposta de negociação');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelNegotiation = async (negotiationId: string) => {
    if (!confirm('Deseja realmente cancelar esta negociação?')) return;

    try {
      const { error } = await supabase
        .from('debt_negotiations')
        .update({ status: 'cancelled' })
        .eq('id', negotiationId);

      if (error) throw error;

      alert('Negociação cancelada com sucesso. Você pode enviar uma nova proposta se desejar.');
      loadData();
    } catch (error) {
      console.error('Error cancelling negotiation:', error);
      alert('Erro ao cancelar negociação');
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

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date().getTime();
    const expiry = new Date(expiresAt).getTime();
    const diff = expiry - now;

    if (diff <= 0) {
      return { expired: true, text: 'Expirado' };
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return {
      expired: false,
      text: `${hours}h ${minutes}min restantes`,
      hours,
      minutes,
    };
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'pix':
        return <DollarSign className="h-5 w-5" />;
      case 'credit_card':
      case 'debit_card':
        return <CreditCard className="h-5 w-5" />;
      case 'bank_slip':
      case 'cash':
        return <Banknote className="h-5 w-5" />;
      default:
        return <DollarSign className="h-5 w-5" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: {
        label: 'Aguardando Resposta',
        icon: <Clock className="h-4 w-4" />,
        className: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      },
      accepted: {
        label: 'Aceita',
        icon: <CheckCircle className="h-4 w-4" />,
        className: 'bg-green-100 text-green-800 border-green-200',
      },
      rejected: {
        label: 'Recusada',
        icon: <XCircle className="h-4 w-4" />,
        className: 'bg-red-100 text-red-800 border-red-200',
      },
      cancelled: {
        label: 'Cancelada',
        icon: <XCircle className="h-4 w-4" />,
        className: 'bg-gray-100 text-gray-800 border-gray-200',
      },
    };

    const badge = badges[status as keyof typeof badges] || badges.pending;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${badge.className}`}>
        {badge.icon}
        {badge.label}
      </span>
    );
  };

  const totalDebt = overdueInstallments.reduce((sum, inst) => sum + parseFloat(inst.amount.toString()), 0);
  const hasPendingNegotiation = negotiations.some(n => n.status === 'pending');
  const hasActiveAcceptedNegotiation = negotiations.some(n => {
    if (n.status !== 'accepted') return false;
    if (!n.expires_at) return n.status === 'accepted';
    const now = new Date().getTime();
    const expiry = new Date(n.expires_at).getTime();
    return expiry > now;
  });

  const canNegotiate = overdueInstallments.length > 0 && !hasActiveAcceptedNegotiation && !hasPendingNegotiation;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600 text-sm">Carregando negociações...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Negociar Dívidas</h1>
          <p className="mt-1 text-gray-600">Proponha condições de pagamento para suas parcelas em atraso</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setLoading(true);
            loadData();
          }}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {canNegotiate && (
        <Card className={`border-orange-300 bg-gradient-to-r ${hasPendingNegotiation ? 'from-blue-50 to-blue-100' : 'from-orange-50 to-yellow-50'}`}>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className={`rounded-full p-2 ${hasPendingNegotiation ? 'bg-blue-100' : 'bg-orange-100'}`}>
                    {hasPendingNegotiation ? (
                      <Clock className="h-6 w-6 text-blue-600" />
                    ) : (
                      <AlertCircle className="h-6 w-6 text-orange-600" />
                    )}
                  </div>
                </div>
                <div className="flex-1">
                  {hasPendingNegotiation ? (
                    <>
                      <h3 className="text-lg font-bold text-blue-900 mb-1">
                        Negociação Pendente
                      </h3>
                      <p className="text-blue-700 mb-2">
                        Você já enviou uma proposta de negociação.
                      </p>
                      <p className="text-sm text-blue-600 mb-4">
                        Aguarde a resposta da loja. Você será notificado quando a loja avaliar sua proposta.
                      </p>
                      <Button
                        variant="secondary"
                        disabled
                        className="opacity-60 cursor-not-allowed"
                      >
                        <Clock className="h-4 w-4 mr-2" />
                        Aguardando Resposta da Loja
                      </Button>
                    </>
                  ) : (
                    <>
                      <h3 className="text-lg font-bold text-orange-900 mb-1">
                        Você possui {overdueInstallments.length} parcela(s) em atraso
                      </h3>
                      <p className="text-orange-700 mb-2">
                        Total em atraso: <span className="font-bold text-xl">{formatCurrency(totalDebt)}</span>
                      </p>
                      <p className="text-sm text-orange-600 mb-4">
                        Negocie suas dívidas e proponha novas condições de pagamento que cabem no seu orçamento.
                      </p>
                      <Button
                        variant="primary"
                        onClick={() => setShowNewNegotiationModal(true)}
                        className="bg-orange-600 hover:bg-orange-700"
                      >
                        <Send className="h-4 w-4 mr-2" />
                        Propor Negociação
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="border-t border-orange-200 pt-4">
                <h4 className="font-semibold text-gray-900 mb-3">Parcelas em Atraso:</h4>
                <div className="space-y-2">
                  {overdueInstallments.map((inst) => (
                    <div
                      key={inst.id}
                      className="flex items-center justify-between p-3 bg-white rounded-lg border border-orange-200"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{inst.sale?.description || 'Compra'}</p>
                        <p className="text-sm text-gray-600">Vencimento: {formatDate(inst.due_date)}</p>
                      </div>
                      <p className="font-bold text-gray-900">{formatCurrency(parseFloat(inst.amount.toString()))}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Histórico de Negociações</h2>

        {!canNegotiate && overdueInstallments.length === 0 && negotiations.length === 0 && (
        <Card className="border-green-200 bg-green-50">
          <CardContent>
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <p className="text-green-900 font-medium mb-2">Parabéns! Você está em dia!</p>
              <p className="text-sm text-green-700">
                Você não possui parcelas em atraso e nenhuma negociação ativa.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {hasActiveAcceptedNegotiation && overdueInstallments.length === 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent>
            <div className="text-center py-12">
              <CheckCircle className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <p className="text-blue-900 font-medium mb-2">Negociação Aceita!</p>
              <p className="text-sm text-blue-700">
                Sua renegociação foi aceita pela loja. Suas novas parcelas já foram geradas.
                Consulte a aba "Minhas Parcelas" para visualizar.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {negotiations.length > 0 && (
        <div className="space-y-4">
          {negotiations.map((negotiation) => (
              <Card key={negotiation.id} className="hover:shadow-lg transition-all duration-200">
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <HandshakeIcon className="h-5 w-5 text-blue-600" />
                          <h3 className="text-lg font-semibold text-gray-900">
                            Negociação #{negotiation.id.slice(0, 8)}
                          </h3>
                          {getStatusBadge(negotiation.status)}
                        </div>
                        <p className="text-sm text-gray-600">
                          Enviada em {formatDate(negotiation.created_at)}
                        </p>
                        {negotiation.responded_at && (
                          <p className="text-sm text-gray-600">
                            Respondida em {formatDate(negotiation.responded_at)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Valor da Dívida</p>
                        <p className="text-lg font-bold text-gray-900">
                          {formatCurrency(negotiation.total_debt_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Valor Proposto</p>
                        <p className="text-lg font-bold text-blue-600">
                          {formatCurrency(negotiation.proposed_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Parcelamento</p>
                        <p className="text-lg font-bold text-gray-900">
                          {negotiation.proposed_installments}x de{' '}
                          {formatCurrency(negotiation.proposed_amount / negotiation.proposed_installments)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">Sua Justificativa:</p>
                        <p className="text-sm text-gray-600 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          {negotiation.customer_notes}
                        </p>
                      </div>

                      {negotiation.store_notes && (
                        <div>
                          <p className="text-sm font-semibold text-gray-700 mb-2">Resposta da Loja:</p>
                          <p
                            className={`text-sm p-3 rounded-lg border ${
                              negotiation.status === 'accepted'
                                ? 'text-green-700 bg-green-50 border-green-200'
                                : 'text-red-700 bg-red-50 border-red-200'
                            }`}
                          >
                            {negotiation.store_notes}
                          </p>
                        </div>
                      )}
                    </div>

                    {negotiation.status === 'pending' && (
                      <div className="pt-3 border-t border-gray-200">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleCancelNegotiation(negotiation.id)}
                        >
                          Cancelar Negociação
                        </Button>
                      </div>
                    )}

                    {negotiation.status === 'accepted' && (
                      <div className="space-y-4">
                        <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                          <div className="flex items-start gap-2">
                            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-green-800 mb-2">
                                Proposta aceita! Suas novas parcelas foram geradas.
                              </p>
                              <p className="text-xs text-green-700 mb-1">
                                <strong>Novo acordo:</strong> {negotiation.proposed_installments}x de{' '}
                                {formatCurrency(negotiation.proposed_amount / negotiation.proposed_installments)}
                              </p>
                              <p className="text-xs text-green-700">
                                Loja: {negotiation.store?.name}
                              </p>
                            </div>
                          </div>
                        </div>

                        {negotiation.expires_at && negotiation.available_payment_methods && (
                          <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-300">
                            <div className="flex items-start gap-3 mb-4">
                              <Clock className="h-5 w-5 text-blue-600 mt-0.5" />
                              <div className="flex-1">
                                <h4 className="text-sm font-bold text-blue-900 mb-1">
                                  Formas de Pagamento Disponíveis
                                </h4>
                                {(() => {
                                  const timeInfo = getTimeRemaining(negotiation.expires_at!);
                                  return (
                                    <p className={`text-xs font-medium ${timeInfo.expired ? 'text-red-600' : 'text-blue-700'}`}>
                                      {timeInfo.expired ? (
                                        '⚠️ Oferta expirada'
                                      ) : (
                                        <>
                                          ⏰ Válido por: <span className="font-bold">{timeInfo.text}</span> (até {new Date(negotiation.expires_at).toLocaleString('pt-BR')})
                                        </>
                                      )}
                                    </p>
                                  );
                                })()}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {negotiation.available_payment_methods
                                .filter(pm => pm.available)
                                .map((paymentMethod, index) => (
                                  <div
                                    key={index}
                                    className="flex items-center gap-3 p-3 bg-white rounded-lg border border-blue-200 hover:border-blue-400 transition-colors"
                                  >
                                    <div className="flex-shrink-0 text-blue-600">
                                      {getPaymentMethodIcon(paymentMethod.method)}
                                    </div>
                                    <div>
                                      <p className="text-sm font-semibold text-gray-900">
                                        {paymentMethod.label}
                                      </p>
                                      <p className="text-xs text-gray-600">
                                        Disponível para pagamento
                                      </p>
                                    </div>
                                  </div>
                                ))}
                            </div>

                            <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                              <div className="flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                                <p className="text-xs text-yellow-800">
                                  <strong>Importante:</strong> Esta oferta é válida por 24 horas a partir da aceitação pela loja.
                                  Após este período, você precisará negociar novamente. Veja suas novas parcelas na aba "Minhas Parcelas".
                                </p>
                              </div>
                            </div>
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
      </div>

      <Modal
        isOpen={showNewNegotiationModal}
        onClose={() => setShowNewNegotiationModal(false)}
        title="Propor Negociação de Dívida"
      >
        <div className="space-y-6">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm font-medium text-blue-900 mb-1">Valor Total em Atraso</p>
            <p className="text-2xl font-bold text-blue-700">{formatCurrency(totalDebt)}</p>
          </div>

          <Input
            label="Valor que Você Pode Pagar"
            type="number"
            step="0.01"
            placeholder="Ex: 500.00"
            value={formData.proposedAmount}
            onChange={(e) => setFormData({ ...formData, proposedAmount: e.target.value })}
            required
            icon={<DollarSign className="h-5 w-5 text-gray-400" />}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Número de Parcelas
            </label>
            <select
              value={formData.proposedInstallments}
              onChange={(e) => setFormData({ ...formData, proposedInstallments: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="1">1x (à vista)</option>
              <option value="2">2x</option>
              <option value="3">3x</option>
              <option value="4">4x</option>
              <option value="5">5x</option>
              <option value="6">6x</option>
              <option value="8">8x</option>
              <option value="10">10x</option>
              <option value="12">12x</option>
            </select>
            {formData.proposedAmount && formData.proposedInstallments && (
              <p className="mt-2 text-sm text-gray-600">
                Você pagará {formData.proposedInstallments}x de{' '}
                <span className="font-semibold">
                  {formatCurrency(parseFloat(formData.proposedAmount) / parseInt(formData.proposedInstallments))}
                </span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Justifique Sua Proposta *
            </label>
            <textarea
              value={formData.customerNotes}
              onChange={(e) => setFormData({ ...formData, customerNotes: e.target.value })}
              rows={4}
              placeholder="Explique sua situação e por que está propondo este valor..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              Seja honesto e transparente. Isso ajuda a loja a entender sua situação.
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setShowNewNegotiationModal(false)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmitNegotiation}
              disabled={submitting}
            >
              {submitting ? 'Enviando...' : 'Enviar Proposta'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
