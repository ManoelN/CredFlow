import { useState, FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import { DollarSign, Calendar, CreditCard } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  installment: {
    id: string;
    amount: string;
    due_date: string;
    late_fee?: number;
    interest?: number;
    original_amount?: string;
  };
  onPaymentSuccess: () => void;
}

export default function PaymentModal({ isOpen, onClose, installment, onPaymentSuccess }: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<string>('dinheiro');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const totalAmount = parseFloat(installment.amount);
  const lateFee = installment.late_fee || 0;
  const interest = installment.interest || 0;
  const originalAmount = installment.original_amount ? parseFloat(installment.original_amount) : totalAmount;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProcessing(true);

    try {
      const receiptNumber = `REC-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;

      const { error: updateError } = await supabase
        .from('installments')
        .update({
          status: 'paid',
          paid_date: paymentDate,
          payment_method: paymentMethod,
        })
        .eq('id', installment.id);

      if (updateError) {
        console.error('Error updating installment:', updateError);
        throw new Error(`Erro ao atualizar parcela: ${updateError.message}`);
      }

      const { error: receiptError } = await supabase
        .from('payment_receipts')
        .insert([{
          installment_id: installment.id,
          receipt_number: receiptNumber,
          payment_date: paymentDate,
          amount_paid: totalAmount,
          payment_method: paymentMethod,
          notes,
        }]);

      if (receiptError) {
        console.error('Error creating receipt:', receiptError);
      }

      if (paymentMethod !== 'dinheiro') {
        await supabase
          .from('payment_methods')
          .insert([{
            installment_id: installment.id,
            method: paymentMethod,
            amount: totalAmount,
          }]);
      }

      const { data: installmentData } = await supabase
        .from('installments')
        .select('customer_id, sale_id')
        .eq('id', installment.id)
        .single();

      if (installmentData?.customer_id) {
        const { updateCustomerCreditScore } = await import('../services/creditScore');
        await updateCustomerCreditScore(supabase, installmentData.customer_id);
      }

      if (installmentData?.sale_id) {
        const { data: saleData } = await supabase
          .from('sales')
          .select('store_id')
          .eq('id', installmentData.sale_id)
          .single();

        if (saleData?.store_id) {
          await supabase
            .from('payments')
            .insert([{
              store_id: saleData.store_id,
              amount: totalAmount,
              payment_method: paymentMethod,
              payment_date: paymentDate,
            }]);
        }
      }

      alert(`Pagamento registrado com sucesso!\nRecibo: ${receiptNumber}`);
      onPaymentSuccess();
      onClose();
    } catch (error) {
      console.error('Error processing payment:', error);
      alert('Erro ao processar pagamento');
    } finally {
      setProcessing(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Pagamento">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-700">Valor Original:</span>
            <span className="text-sm font-medium text-gray-900">{formatCurrency(originalAmount)}</span>
          </div>

          {lateFee > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-700">Multa por Atraso:</span>
              <span className="text-sm font-medium text-red-600">+ {formatCurrency(lateFee)}</span>
            </div>
          )}

          {interest > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-700">Juros:</span>
              <span className="text-sm font-medium text-red-600">+ {formatCurrency(interest)}</span>
            </div>
          )}

          <div className="border-t border-blue-300 pt-2 mt-2">
            <div className="flex justify-between items-center">
              <span className="text-base font-semibold text-gray-900">Total a Pagar:</span>
              <span className="text-xl font-bold text-blue-600">{formatCurrency(totalAmount)}</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="inline h-4 w-4 mr-1" />
            Forma de Pagamento
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="dinheiro">Dinheiro</option>
            <option value="pix">PIX</option>
            <option value="debito">Cartão de Débito</option>
            <option value="credito">Cartão de Crédito</option>
            <option value="boleto">Boleto</option>
            <option value="outro">Outro</option>
          </select>
        </div>

        <Input
          label="Data do Pagamento"
          type="date"
          value={paymentDate}
          onChange={(e) => setPaymentDate(e.target.value)}
          required
          icon={<Calendar className="h-4 w-4" />}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Observações (opcional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Informações adicionais sobre o pagamento..."
          />
        </div>

        <div className="flex space-x-3 pt-4">
          <Button type="submit" fullWidth disabled={processing}>
            <DollarSign className="h-5 w-5 mr-2" />
            {processing ? 'Processando...' : 'Confirmar Pagamento'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={onClose}
            disabled={processing}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
