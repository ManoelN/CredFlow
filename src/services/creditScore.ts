interface CreditScoreFactors {
  totalPurchases: number;
  totalSpent: number;
  onTimePayments: number;
  latePayments: number;
  currentDebt: number;
  daysSinceLastPurchase: number;
}

export function calculateCreditScore(factors: CreditScoreFactors): number {
  let score = 500;

  if (factors.totalPurchases > 0) {
    score += Math.min(factors.totalPurchases * 5, 100);
  }

  if (factors.totalSpent > 0) {
    score += Math.min(Math.floor(factors.totalSpent / 100), 50);
  }

  const totalPayments = factors.onTimePayments + factors.latePayments;
  if (totalPayments > 0) {
    const onTimeRate = factors.onTimePayments / totalPayments;
    score += Math.floor(onTimeRate * 200);
  }

  score -= factors.latePayments * 10;

  if (factors.currentDebt > 5000) {
    score -= Math.min(Math.floor((factors.currentDebt - 5000) / 100), 100);
  }

  if (factors.daysSinceLastPurchase > 180) {
    score -= Math.min(Math.floor((factors.daysSinceLastPurchase - 180) / 30), 50);
  }

  return Math.max(0, Math.min(1000, score));
}

export async function updateCustomerCreditScore(
  supabase: any,
  customerId: string
): Promise<number> {
  try {
    const { data: sales } = await supabase
      .from('sales')
      .select('total_amount, created_at')
      .eq('customer_id', customerId);

    const { data: installments } = await supabase
      .from('installments')
      .select('status, paid_date, due_date')
      .eq('customer_id', customerId);

    const totalPurchases = sales?.length || 0;
    const totalSpent = sales?.reduce((sum: number, sale: any) => sum + parseFloat(sale.total_amount), 0) || 0;

    const onTimePayments = installments?.filter((i: any) => {
      if (i.status === 'paid' && i.paid_date && i.due_date) {
        return new Date(i.paid_date) <= new Date(i.due_date);
      }
      return false;
    }).length || 0;

    const latePayments = installments?.filter((i: any) => {
      if (i.status === 'paid' && i.paid_date && i.due_date) {
        return new Date(i.paid_date) > new Date(i.due_date);
      }
      return i.status === 'overdue';
    }).length || 0;

    const currentDebt = installments?.filter((i: any) => i.status !== 'paid' && i.status !== 'cancelled')
      .reduce((sum: number, i: any) => sum + parseFloat(i.amount || 0), 0) || 0;

    const lastPurchase = sales && sales.length > 0
      ? new Date(Math.max(...sales.map((s: any) => new Date(s.created_at).getTime())))
      : null;

    const daysSinceLastPurchase = lastPurchase
      ? Math.floor((Date.now() - lastPurchase.getTime()) / (1000 * 60 * 60 * 24))
      : 365;

    const score = calculateCreditScore({
      totalPurchases,
      totalSpent,
      onTimePayments,
      latePayments,
      currentDebt,
      daysSinceLastPurchase,
    });

    const { data: existingScore } = await supabase
      .from('customer_credit_score')
      .select('id')
      .eq('customer_id', customerId)
      .maybeSingle();

    if (existingScore) {
      await supabase
        .from('customer_credit_score')
        .update({
          score,
          total_purchases: totalPurchases,
          total_spent: totalSpent,
          on_time_payments: onTimePayments,
          late_payments: latePayments,
          current_debt: currentDebt,
          last_purchase_date: lastPurchase?.toISOString().split('T')[0],
          updated_at: new Date().toISOString(),
        })
        .eq('customer_id', customerId);
    } else {
      await supabase
        .from('customer_credit_score')
        .insert([{
          customer_id: customerId,
          score,
          total_purchases: totalPurchases,
          total_spent: totalSpent,
          on_time_payments: onTimePayments,
          late_payments: latePayments,
          current_debt: currentDebt,
          last_purchase_date: lastPurchase?.toISOString().split('T')[0],
        }]);
    }

    return score;
  } catch (error) {
    console.error('Error updating credit score:', error);
    return 500;
  }
}
