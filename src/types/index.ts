export interface Store {
  id: string;
  owner_id: string;
  name: string;
  cnpj?: string;
  phone: string;
  address?: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  store_id: string;
  name: string;
  cpf_cnpj?: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  status: 'active' | 'inactive' | 'blocked';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  store_id: string;
  customer_id: string;
  total_amount: number;
  installments_count: number;
  description?: string;
  status: 'active' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  customer?: Customer;
}

export interface Installment {
  id: string;
  store_id: string;
  sale_id: string;
  customer_id: string;
  installment_number: number;
  amount: number;
  original_amount?: number;
  late_fee?: number;
  interest?: number;
  discount?: number;
  due_date: string;
  paid_date?: string;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  payment_method?: 'pix' | 'card' | 'cash' | 'link' | 'other';
  payment_link?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  customer?: Customer;
  sale?: Sale;
}

export interface Payment {
  id: string;
  store_id: string;
  installment_id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  transaction_id?: string;
  notes?: string;
  created_at: string;
}

export interface Expense {
  id: string;
  store_id: string;
  description: string;
  amount: number;
  category?: string;
  expense_date: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardMetrics {
  totalReceivable: number;
  pendingInstallments: number;
  paidInstallments: number;
  overdueInstallments: number;
  totalReceived: number;
  totalExpenses: number;
  balance: number;
}

export interface CustomerScore {
  customerId: string;
  score: number;
  riskLevel: 'low' | 'medium' | 'high';
  totalPurchases: number;
  totalPaid: number;
  latePayments: number;
  avgDaysLate: number;
  lastPurchaseDate: string | null;
}

export interface CashFlowPrediction {
  next7Days: number;
  next15Days: number;
  next30Days: number;
  predictedVsRealized: {
    predicted: number;
    realized: number;
    accuracy: number;
  };
}

export interface Insight {
  id: string;
  type: 'warning' | 'success' | 'info' | 'danger';
  title: string;
  message: string;
  priority: number;
  actionable: boolean;
  action?: string;
}

export interface Recommendation {
  id: string;
  category: 'risk' | 'collection' | 'payment_terms' | 'operational';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  customerId?: string;
}
