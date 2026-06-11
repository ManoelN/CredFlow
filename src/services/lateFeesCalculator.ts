interface StoreSettings {
  interest_rate: number;
  late_fee: number;
  late_fee_percentage: number;
  enable_auto_late_fees: boolean;
}

interface LateFeesResult {
  lateFee: number;
  interest: number;
  totalAmount: number;
  daysLate: number;
}

export function calculateLateFees(
  originalAmount: number,
  dueDate: string,
  settings: StoreSettings,
  currentDate: Date = new Date()
): LateFeesResult {
  const due = new Date(dueDate);
  const today = new Date(currentDate);
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  const daysLate = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));

  if (daysLate <= 0 || !settings.enable_auto_late_fees) {
    return {
      lateFee: 0,
      interest: 0,
      totalAmount: originalAmount,
      daysLate: 0,
    };
  }

  let lateFee = settings.late_fee;
  const percentageFee = (originalAmount * settings.late_fee_percentage) / 100;
  lateFee += percentageFee;

  const dailyInterestRate = settings.interest_rate / 100;
  const interest = originalAmount * dailyInterestRate * daysLate;

  const totalAmount = originalAmount + lateFee + interest;

  return {
    lateFee: Math.round(lateFee * 100) / 100,
    interest: Math.round(interest * 100) / 100,
    totalAmount: Math.round(totalAmount * 100) / 100,
    daysLate,
  };
}

export async function applyLateFeesToInstallment(
  supabase: any,
  installmentId: string,
  storeId: string
): Promise<boolean> {
  try {
    const { data: settings } = await supabase
      .from('store_settings')
      .select('*')
      .eq('store_id', storeId)
      .maybeSingle();

    if (!settings || !settings.enable_auto_late_fees) {
      return false;
    }

    const { data: installment } = await supabase
      .from('installments')
      .select('*')
      .eq('id', installmentId)
      .single();

    if (!installment || installment.status !== 'overdue') {
      return false;
    }

    const originalAmount = installment.original_amount || installment.amount;
    const fees = calculateLateFees(parseFloat(originalAmount), installment.due_date, settings);

    if (fees.daysLate > 0) {
      await supabase
        .from('installments')
        .update({
          late_fee: fees.lateFee,
          interest: fees.interest,
          amount: fees.totalAmount,
          original_amount: originalAmount,
        })
        .eq('id', installmentId);

      return true;
    }

    return false;
  } catch (error) {
    console.error('Error applying late fees:', error);
    return false;
  }
}
