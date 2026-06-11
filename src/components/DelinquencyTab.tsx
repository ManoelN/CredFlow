import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { updateCustomerCreditScore } from '../services/creditScore';
import Card, { CardContent } from './Card';
import Button from './Button';
import ScoreBadge from './ScoreBadge';
import Modal from './Modal';
import { AlertCircle, DollarSign, Calendar, RefreshCw, Lock, Unlock, Handshake, Check, X } from 'lucide-react';

interface DelinquentCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  total_overdue: number;
  overdue_count: number;
  days_overdue: number;
  score?: number;
  blocked?: boolean;
}

interface Negotiation {
  id: string;
  customer_id: string;
  store_id: string;
  total_debt_amount: number;
  proposed_amount: number;
  proposed_installments: number;
  customer_notes: string;
  created_at: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
}

interface DelinquencyTabProps {
  storeId: string;
}

export default function DelinquencyTab({ storeId }: DelinquencyTabProps) {
  const [customers, setCustomers] = useState<DelinquentCustomer[]>([]);
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [respondingNegotiation, setRespondingNegotiation] = useState<Negotiation | null>(null);
  const [responseNotes, setResponseNotes] = useState('');

  useEffect(() => {
    loadDelinquentCustomers();
    loadPendingNegotiations();
  }, [storeId]);

  const loadPendingNegotiations = async () => {
    try {
      const { data, error } = await supabase
        .from('debt_negotiations')
        .select(`
          *,
          customer:customers(name, email, phone)
        `)
        .eq('store_id', storeId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNegotiations(data || []);
    } catch (error) {
      console.error('Error loading negotiations:', error);
    }
  };

  const loadDelinquentCustomers = async () => {
    try {
      const { data: installments } = await supabase
        .from('installments')
        .select(`
          id,
          amount,
          due_date,
          customer_id,
          customers (
            id,
            name,
            email,
            phone
          )
        `)
        .eq('status', 'overdue')
        .not('customer_id', 'is', null);

      if (!installments) return;

      const customerMap = new Map<string, DelinquentCustomer>();

      for (const inst of installments) {
        const customer = inst.customers as any;
        if (!customer) continue;

        const dueDate = new Date(inst.due_date);
        const today = new Date();
        const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

        if (customerMap.has(customer.id)) {
          const existing = customerMap.get(customer.id)!;
          existing.total_overdue += parseFloat(inst.amount);
          existing.overdue_count += 1;
          existing.days_overdue = Math.max(existing.days_overdue, daysOverdue);
        } else {
          customerMap.set(customer.id, {
            id: customer.id,
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            total_overdue: parseFloat(inst.amount),
            overdue_count: 1,
            days_overdue: daysOverdue,
          });
        }
      }

      const customerList = Array.from(customerMap.values());

      for (const customer of customerList) {
        const { data: scoreData } = await supabase
          .from('customer_credit_score')
          .select('score, blocked')
          .eq('customer_id', customer.id)
          .maybeSingle();

        if (scoreData) {
          customer.score = scoreData.score;
          customer.blocked = scoreData.blocked;
        }
      }

      customerList.sort((a, b) => b.total_overdue - a.total_overdue);
      setCustomers(customerList);
    } catch (error) {
      console.error('Error loading delinquent customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateScore = async (customerId: string) => {
    setUpdating(customerId);
    try {
      await updateCustomerCreditScore(supabase, customerId);
      await loadDelinquentCustomers();
      alert('Score atualizado com sucesso!');
    } catch (error) {
      console.error('Error updating score:', error);
      alert('Erro ao atualizar score');
    } finally {
      setUpdating(null);
    }
  };

  const handleToggleBlock = async (customerId: string, currentlyBlocked: boolean) => {
    try {
      const { data: existingScore } = await supabase
        .from('customer_credit_score')
        .select('id')
        .eq('customer_id', customerId)
        .maybeSingle();

      if (existingScore) {
        await supabase
          .from('customer_credit_score')
          .update({
            blocked: !currentlyBlocked,
            block_reason: !currentlyBlocked ? 'Bloqueado por inadimplência' : null,
          })
          .eq('customer_id', customerId);
      } else {
        await supabase
          .from('customer_credit_score')
          .insert([{
            customer_id: customerId,
            blocked: true,
            block_reason: 'Bloqueado por inadimplência',
          }]);
      }

      await loadDelinquentCustomers();
      alert(`Cliente ${!currentlyBlocked ? 'bloqueado' : 'desbloqueado'} com sucesso!`);
    } catch (error) {
      console.error('Error toggling block:', error);
      alert('Erro ao alterar status do cliente');
    }
  };

  const handleRespondNegotiation = async (negotiationId: string, accept: boolean) => {
    try {
      if (!respondingNegotiation) return;

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      const availablePaymentMethods = [
        { method: 'pix', label: 'PIX', available: true },
        { method: 'credit_card', label: 'Cartão de Crédito', available: true },
        { method: 'debit_card', label: 'Cartão de Débito', available: true },
        { method: 'bank_slip', label: 'Boleto Bancário', available: true },
        { method: 'cash', label: 'Dinheiro', available: true },
      ];

      const { error: updateError } = await supabase
        .from('debt_negotiations')
        .update({
          status: accept ? 'accepted' : 'rejected',
          store_notes: responseNotes,
          responded_at: new Date().toISOString(),
          expires_at: accept ? expiresAt.toISOString() : null,
          available_payment_methods: accept ? availablePaymentMethods : null,
        })
        .eq('id', negotiationId);

      if (updateError) throw updateError;

      if (accept) {
        const { data: overdueInstallments, error: installmentsError } = await supabase
          .from('installments')
          .select('id')
          .eq('store_id', respondingNegotiation.store_id)
          .eq('customer_id', respondingNegotiation.customer_id)
          .eq('status', 'overdue');

        if (installmentsError) throw installmentsError;

        if (overdueInstallments && overdueInstallments.length > 0) {
          const installmentIds = overdueInstallments.map((i: any) => i.id);

          const { error: cancelError } = await supabase
            .from('installments')
            .update({
              status: 'cancelled',
              notes: `Parcela cancelada - Renegociada via negociação #${negotiationId.slice(0, 8)}`
            })
            .in('id', installmentIds);

          if (cancelError) throw cancelError;
        }

        const { data: saleData, error: saleError } = await supabase
          .from('sales')
          .insert({
            store_id: respondingNegotiation.store_id,
            customer_id: respondingNegotiation.customer_id,
            total_amount: respondingNegotiation.proposed_amount,
            installments_count: respondingNegotiation.proposed_installments,
            description: `Renegociação de Dívida - Acordo #${negotiationId.slice(0, 8)}`,
            status: 'active'
          })
          .select()
          .single();

        if (saleError) throw saleError;

        const installmentAmount = respondingNegotiation.proposed_amount / respondingNegotiation.proposed_installments;
        const today = new Date();

        const newInstallments = [];
        for (let i = 0; i < respondingNegotiation.proposed_installments; i++) {
          const dueDate = new Date(today);
          dueDate.setMonth(today.getMonth() + i + 1);

          newInstallments.push({
            store_id: respondingNegotiation.store_id,
            sale_id: saleData.id,
            customer_id: respondingNegotiation.customer_id,
            installment_number: i + 1,
            amount: installmentAmount,
            due_date: dueDate.toISOString().split('T')[0],
            status: 'pending',
            notes: `Parcela ${i + 1}/${respondingNegotiation.proposed_installments} da renegociação #${negotiationId.slice(0, 8)}`
          });
        }

        const { error: installmentsInsertError } = await supabase
          .from('installments')
          .insert(newInstallments);

        if (installmentsInsertError) throw installmentsInsertError;
      }

      alert(`Negociação ${accept ? 'aceita' : 'rejeitada'} com sucesso!${accept ? ' Novas parcelas foram criadas.' : ''}`);
      setRespondingNegotiation(null);
      setResponseNotes('');
      await loadPendingNegotiations();
      await loadDelinquentCustomers();
    } catch (error) {
      console.error('Error responding to negotiation:', error);
      alert('Erro ao responder negociação');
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

  if (customers.length === 0) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Nenhum cliente inadimplente no momento</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {negotiations.length > 0 && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Handshake className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-blue-900">
                  {negotiations.length} proposta{negotiations.length > 1 ? 's' : ''} de negociação pendente{negotiations.length > 1 ? 's' : ''}
                </h3>
                <p className="text-sm text-blue-700 mt-1">
                  Clientes aguardando resposta da loja
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-4">
            {negotiations.map((negotiation) => (
              <Card key={negotiation.id} className="border-blue-200 hover:shadow-md transition-shadow">
                <CardContent>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">{negotiation.customer.name}</h3>
                          <p className="text-sm text-gray-600">{negotiation.customer.email}</p>
                          <p className="text-sm text-gray-600">{negotiation.customer.phone}</p>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          <Handshake className="h-3 w-3" />
                          Aguardando
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                        <div className="flex items-center gap-2 text-sm">
                          <DollarSign className="h-4 w-4 text-red-600" />
                          <div>
                            <p className="text-gray-600">Dívida Total</p>
                            <p className="font-semibold text-red-600">
                              {formatCurrency(negotiation.total_debt_amount)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-sm">
                          <DollarSign className="h-4 w-4 text-green-600" />
                          <div>
                            <p className="text-gray-600">Valor Proposto</p>
                            <p className="font-semibold text-green-600">
                              {formatCurrency(negotiation.proposed_amount)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-sm">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="text-gray-600">Parcelamento</p>
                            <p className="font-semibold text-gray-900">
                              {negotiation.proposed_installments}x de {formatCurrency(negotiation.proposed_amount / negotiation.proposed_installments)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {negotiation.customer_notes && (
                        <div className="bg-gray-50 rounded-lg p-3">
                          <p className="text-xs font-medium text-gray-700 mb-1">Justificativa do cliente:</p>
                          <p className="text-sm text-gray-900">{negotiation.customer_notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 min-w-[140px]">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setRespondingNegotiation(negotiation);
                          setResponseNotes('');
                        }}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Aceitar
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setRespondingNegotiation(negotiation);
                          setResponseNotes('');
                        }}
                        className="border-red-300 text-red-700 hover:bg-red-50"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Rejeitar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-yellow-900">
              {customers.length} cliente{customers.length > 1 ? 's' : ''} com parcelas vencidas
            </h3>
            <p className="text-sm text-yellow-700 mt-1">
              Total em atraso: {formatCurrency(customers.reduce((sum, c) => sum + c.total_overdue, 0))}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {customers.map((customer) => (
          <Card key={customer.id} className="hover:shadow-md transition-shadow">
            <CardContent>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">{customer.name}</h3>
                      <p className="text-sm text-gray-600">{customer.email}</p>
                      <p className="text-sm text-gray-600">{customer.phone}</p>
                    </div>
                    {customer.blocked && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        <Lock className="h-3 w-3" />
                        Bloqueado
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="h-4 w-4 text-red-600" />
                      <div>
                        <p className="text-gray-600">Total em atraso</p>
                        <p className="font-semibold text-red-600">
                          {formatCurrency(customer.total_overdue)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <AlertCircle className="h-4 w-4 text-orange-600" />
                      <div>
                        <p className="text-gray-600">Parcelas vencidas</p>
                        <p className="font-semibold text-gray-900">
                          {customer.overdue_count}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <div>
                        <p className="text-gray-600">Dias em atraso</p>
                        <p className="font-semibold text-gray-900">
                          {customer.days_overdue} dias
                        </p>
                      </div>
                    </div>
                  </div>

                  {customer.score !== undefined && (
                    <div className="mt-3">
                      <ScoreBadge score={customer.score} size="sm" />
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 min-w-[140px]">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleUpdateScore(customer.id)}
                    disabled={updating === customer.id}
                  >
                    <RefreshCw className={`h-4 w-4 mr-1 ${updating === customer.id ? 'animate-spin' : ''}`} />
                    {updating === customer.id ? 'Atualizando...' : 'Atualizar Score'}
                  </Button>
                  <Button
                    variant={customer.blocked ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => handleToggleBlock(customer.id, customer.blocked || false)}
                  >
                    {customer.blocked ? (
                      <>
                        <Unlock className="h-4 w-4 mr-1" />
                        Desbloquear
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 mr-1" />
                        Bloquear
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {respondingNegotiation && (
        <Modal
          isOpen={true}
          onClose={() => {
            setRespondingNegotiation(null);
            setResponseNotes('');
          }}
          title="Responder Negociação"
        >
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-700 mb-2">
                <strong>Cliente:</strong> {respondingNegotiation.customer.name}
              </p>
              <p className="text-sm text-gray-700 mb-2">
                <strong>Dívida Total:</strong> {formatCurrency(respondingNegotiation.total_debt_amount)}
              </p>
              <p className="text-sm text-gray-700 mb-2">
                <strong>Valor Proposto:</strong> {formatCurrency(respondingNegotiation.proposed_amount)}
              </p>
              <p className="text-sm text-gray-700 mb-2">
                <strong>Parcelamento:</strong> {respondingNegotiation.proposed_installments}x de{' '}
                {formatCurrency(respondingNegotiation.proposed_amount / respondingNegotiation.proposed_installments)}
              </p>
              {respondingNegotiation.customer_notes && (
                <div className="bg-gray-50 rounded-lg p-3 mb-3">
                  <p className="text-xs font-medium text-gray-700 mb-1">Justificativa do cliente:</p>
                  <p className="text-sm text-gray-900">{respondingNegotiation.customer_notes}</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Observações da loja (opcional)
              </label>
              <textarea
                value={responseNotes}
                onChange={(e) => setResponseNotes(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Adicione observações sobre a resposta..."
              />
            </div>

            <div className="flex gap-3 justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setRespondingNegotiation(null);
                  setResponseNotes('');
                }}
              >
                Cancelar
              </Button>
              <Button
                variant="secondary"
                onClick={() => handleRespondNegotiation(respondingNegotiation.id, false)}
                className="border-red-300 text-red-700 hover:bg-red-50"
              >
                <X className="h-4 w-4 mr-1" />
                Rejeitar
              </Button>
              <Button
                variant="primary"
                onClick={() => handleRespondNegotiation(respondingNegotiation.id, true)}
                className="bg-green-600 hover:bg-green-700"
              >
                <Check className="h-4 w-4 mr-1" />
                Aceitar
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
