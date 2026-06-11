import { Customer, Installment, Sale, Payment } from '../types';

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

export interface CustomerLifetimeValue {
  customerId: string;
  clv: number;
  avgPurchaseValue: number;
  purchaseFrequency: number;
  customerLifespan: number;
  projectedValue: number;
  segment: 'star' | 'question_mark' | 'cash_cow' | 'dog';
}

export interface PortfolioHealth {
  overallScore: number;
  healthLevel: 'excellent' | 'good' | 'warning' | 'critical';
  diversificationScore: number;
  collectionEfficiency: number;
  growthRate: number;
  riskConcentration: number;
  metrics: {
    activeCustomers: number;
    avgTicket: number;
    paymentRate: number;
    defaultRate: number;
  };
}

export interface SeasonalityAnalysis {
  salesByMonth: { month: string; sales: number; revenue: number }[];
  salesByWeekday: { weekday: string; sales: number; revenue: number }[];
  paymentsByWeekday: { weekday: string; payments: number; amount: number }[];
  bestSalesDay: string;
  bestPaymentDay: string;
  seasonalTrends: {
    peak: string;
    low: string;
    avgVariation: number;
  };
}

export interface DefaultPrediction {
  customerId: string;
  customerName: string;
  probabilityOfDefault: number;
  riskFactors: string[];
  recommendedAction: string;
  estimatedLoss: number;
}

export interface PaymentBehavior {
  customerId: string;
  customerName: string;
  avgDayOfMonth: number;
  paymentConsistency: number;
  preferredPaymentDay: string;
  earlyPaymentRate: number;
  latePaymentRate: number;
  behaviorType: 'early_payer' | 'on_time' | 'late_payer' | 'inconsistent';
}

export class IntelligenceService {
  static calculateCustomerScore(
    customer: Customer,
    sales: Sale[],
    installments: Installment[],
    payments: Payment[]
  ): CustomerScore {
    const customerSales = sales.filter(s => s.customer_id === customer.id);
    const customerInstallments = installments.filter(i => i.customer_id === customer.id);
    const customerPayments = payments.filter(p => {
      const installment = installments.find(i => i.id === p.installment_id);
      return installment?.customer_id === customer.id;
    });

    const totalPurchases = customerSales.reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    const totalPaid = customerPayments.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);

    const lateInstallments = customerInstallments.filter(i => i.status === 'overdue' || (i.paid_date && new Date(i.paid_date) > new Date(i.due_date)));
    const latePayments = lateInstallments.length;

    let totalDaysLate = 0;
    lateInstallments.forEach(inst => {
      if (inst.paid_date) {
        const dueDate = new Date(inst.due_date);
        const paidDate = new Date(inst.paid_date);
        const daysLate = Math.max(0, Math.floor((paidDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
        totalDaysLate += daysLate;
      } else if (inst.status === 'overdue') {
        const dueDate = new Date(inst.due_date);
        const today = new Date();
        const daysLate = Math.max(0, Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
        totalDaysLate += daysLate;
      }
    });

    const avgDaysLate = latePayments > 0 ? totalDaysLate / latePayments : 0;

    let score = 100;

    const latePaymentRate = customerInstallments.length > 0 ? latePayments / customerInstallments.length : 0;
    score -= latePaymentRate * 40;

    if (avgDaysLate > 30) score -= 20;
    else if (avgDaysLate > 15) score -= 10;
    else if (avgDaysLate > 7) score -= 5;

    const paymentRate = totalPurchases > 0 ? totalPaid / totalPurchases : 0;
    score += paymentRate * 10;

    if (customerSales.length > 10) score += 5;
    else if (customerSales.length > 5) score += 3;

    const lastSale = customerSales.sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    if (lastSale) {
      const daysSinceLastPurchase = Math.floor(
        (new Date().getTime() - new Date(lastSale.created_at).getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysSinceLastPurchase < 30) score += 5;
    }

    score = Math.max(0, Math.min(100, score));

    let riskLevel: 'low' | 'medium' | 'high';
    if (score >= 70) riskLevel = 'low';
    else if (score >= 40) riskLevel = 'medium';
    else riskLevel = 'high';

    return {
      customerId: customer.id,
      score: Math.round(score),
      riskLevel,
      totalPurchases,
      totalPaid,
      latePayments,
      avgDaysLate,
      lastPurchaseDate: lastSale?.created_at || null,
    };
  }

  static predictCashFlow(installments: Installment[]): CashFlowPrediction {
    const today = new Date();
    const next7Days = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const next15Days = new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000);
    const next30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const pendingInstallments = installments.filter(i => i.status === 'pending');

    const next7DaysAmount = pendingInstallments
      .filter(i => new Date(i.due_date) <= next7Days)
      .reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);

    const next15DaysAmount = pendingInstallments
      .filter(i => new Date(i.due_date) <= next15Days)
      .reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);

    const next30DaysAmount = pendingInstallments
      .filter(i => new Date(i.due_date) <= next30Days)
      .reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);

    const last30DaysInstallments = installments.filter(i => {
      const dueDate = new Date(i.due_date);
      const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
      return dueDate >= thirtyDaysAgo && dueDate <= today;
    });

    const predicted = last30DaysInstallments
      .filter(i => i.status === 'pending')
      .reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);

    const realized = last30DaysInstallments
      .filter(i => i.status === 'paid')
      .reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);

    const accuracy = predicted > 0 ? (realized / predicted) * 100 : 100;

    return {
      next7Days: next7DaysAmount * (accuracy / 100),
      next15Days: next15DaysAmount * (accuracy / 100),
      next30Days: next30DaysAmount * (accuracy / 100),
      predictedVsRealized: {
        predicted,
        realized,
        accuracy,
      },
    };
  }

  static generateInsights(
    _customers: Customer[],
    sales: Sale[],
    installments: Installment[],
    payments: Payment[],
    customerScores: CustomerScore[]
  ): Insight[] {
    const insights: Insight[] = [];

    const overdueInstallments = installments.filter(i => i.status === 'overdue');
    const overdueRate = installments.length > 0 ? (overdueInstallments.length / installments.length) * 100 : 0;

    if (overdueRate > 20) {
      insights.push({
        id: 'high-default-rate',
        type: 'danger',
        title: 'Taxa de Inadimplência Alta',
        message: `Sua taxa de inadimplência está em ${overdueRate.toFixed(1)}%. Considere revisar suas políticas de crédito.`,
        priority: 10,
        actionable: true,
        action: 'Revisar clientes de alto risco',
      });
    } else if (overdueRate > 10) {
      insights.push({
        id: 'moderate-default-rate',
        type: 'warning',
        title: 'Atenção à Inadimplência',
        message: `Sua taxa de inadimplência está em ${overdueRate.toFixed(1)}%. Mantenha o monitoramento.`,
        priority: 5,
        actionable: true,
        action: 'Monitorar clientes',
      });
    }

    const highRiskCustomers = customerScores.filter(s => s.riskLevel === 'high');
    if (highRiskCustomers.length > 0) {
      const highRiskDebt = highRiskCustomers.reduce((sum, c) => sum + c.totalPurchases - c.totalPaid, 0);
      const totalDebt = customerScores.reduce((sum, c) => sum + c.totalPurchases - c.totalPaid, 0);
      const highRiskPercentage = totalDebt > 0 ? (highRiskDebt / totalDebt) * 100 : 0;

      insights.push({
        id: 'high-risk-customers',
        type: 'warning',
        title: 'Clientes de Alto Risco',
        message: `${highRiskCustomers.length} clientes de alto risco representam ${highRiskPercentage.toFixed(1)}% dos débitos totais.`,
        priority: 8,
        actionable: true,
        action: 'Ver clientes de risco',
      });
    }

    const paymentsByDay: { [key: string]: number } = {};
    payments.forEach(p => {
      const dayOfWeek = new Date(p.payment_date).toLocaleDateString('pt-BR', { weekday: 'long' });
      paymentsByDay[dayOfWeek] = (paymentsByDay[dayOfWeek] || 0) + parseFloat(p.amount.toString());
    });

    const bestDay = Object.entries(paymentsByDay).sort((a, b) => b[1] - a[1])[0];
    if (bestDay) {
      insights.push({
        id: 'best-payment-day',
        type: 'info',
        title: 'Melhor Dia de Recebimento',
        message: `Seu melhor dia de recebimento é ${bestDay[0]}.`,
        priority: 2,
        actionable: false,
      });
    }

    const salesByInstallments: { [key: number]: { count: number; overdue: number } } = {};
    sales.forEach(s => {
      const saleInstallments = installments.filter(i => i.sale_id === s.id);
      const overdueCount = saleInstallments.filter(i => i.status === 'overdue').length;

      if (!salesByInstallments[s.installments_count]) {
        salesByInstallments[s.installments_count] = { count: 0, overdue: 0 };
      }
      salesByInstallments[s.installments_count].count++;
      salesByInstallments[s.installments_count].overdue += overdueCount;
    });

    const riskyInstallmentCount = Object.entries(salesByInstallments)
      .filter(([_, data]) => data.count > 5 && (data.overdue / data.count) > 0.3)
      .sort((a, b) => b[1].overdue / b[1].count - a[1].overdue / a[1].count)[0];

    if (riskyInstallmentCount) {
      const rate = (riskyInstallmentCount[1].overdue / riskyInstallmentCount[1].count) * 100;
      insights.push({
        id: 'risky-installment-count',
        type: 'warning',
        title: 'Parcelamento com Maior Risco',
        message: `Parcelamentos em ${riskyInstallmentCount[0]}x têm ${rate.toFixed(1)}% de inadimplência.`,
        priority: 6,
        actionable: true,
        action: 'Ajustar política de parcelamento',
      });
    }

    const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const last60Days = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);

    const recentOverdue = overdueInstallments.filter(i => new Date(i.due_date) >= last30Days).length;
    const previousOverdue = overdueInstallments.filter(i => {
      const dueDate = new Date(i.due_date);
      return dueDate >= last60Days && dueDate < last30Days;
    }).length;

    if (recentOverdue > previousOverdue && previousOverdue > 0) {
      const increase = ((recentOverdue - previousOverdue) / previousOverdue) * 100;
      insights.push({
        id: 'increasing-defaults',
        type: 'danger',
        title: 'Aumento na Inadimplência',
        message: `Sua inadimplência aumentou ${increase.toFixed(1)}% no último mês.`,
        priority: 9,
        actionable: true,
        action: 'Ação de cobrança urgente',
      });
    }

    return insights.sort((a, b) => b.priority - a.priority);
  }

  static generateRecommendations(
    customers: Customer[],
    installments: Installment[],
    customerScores: CustomerScore[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    const highRiskCustomers = customerScores.filter(s => s.riskLevel === 'high');
    highRiskCustomers.forEach(score => {
      const customer = customers.find(c => c.id === score.customerId);
      if (customer && customer.status === 'active') {
        recommendations.push({
          id: `risk-${score.customerId}`,
          category: 'risk',
          title: `Limite de crédito para ${customer.name}`,
          description: `Cliente com score ${score.score} e ${score.latePayments} atrasos. Considere limitar parcelamentos a 3x ou exigir entrada.`,
          impact: 'high',
          customerId: score.customerId,
        });
      }
    });

    const overdueInstallments = installments.filter(i => i.status === 'overdue');
    const customerOverdueCount: { [key: string]: number } = {};
    overdueInstallments.forEach(i => {
      customerOverdueCount[i.customer_id] = (customerOverdueCount[i.customer_id] || 0) + 1;
    });

    Object.entries(customerOverdueCount)
      .filter(([_, count]) => count >= 3)
      .forEach(([customerId, count]) => {
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
          recommendations.push({
            id: `collection-${customerId}`,
            category: 'collection',
            title: `Ação de cobrança: ${customer.name}`,
            description: `Cliente com ${count} parcelas em atraso. Recomenda-se contato imediato via WhatsApp e possível bloqueio de novas vendas.`,
            impact: 'high',
            customerId,
          });
        }
      });

    const avgDaysToPayByCustomer = customerScores.map(s => ({
      customerId: s.customerId,
      avgDays: s.avgDaysLate,
    })).filter(c => c.avgDays > 5);

    if (avgDaysToPayByCustomer.length > 0) {
      recommendations.push({
        id: 'payment-terms-adjustment',
        category: 'payment_terms',
        title: 'Ajuste de Datas de Vencimento',
        description: `${avgDaysToPayByCustomer.length} clientes pagam em média ${Math.round(avgDaysToPayByCustomer.reduce((s, c) => s + c.avgDays, 0) / avgDaysToPayByCustomer.length)} dias após o vencimento. Considere ajustar datas de vencimento para dia 5 ou 10 do mês.`,
        impact: 'medium',
      });
    }

    const pendingInstallments = installments.filter(i => i.status === 'pending');
    const upcomingDueInstallments = pendingInstallments.filter(i => {
      const dueDate = new Date(i.due_date);
      const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      return dueDate <= twoDaysFromNow;
    });

    if (upcomingDueInstallments.length > 5) {
      recommendations.push({
        id: 'preventive-collection',
        category: 'collection',
        title: 'Cobrança Preventiva',
        description: `${upcomingDueInstallments.length} parcelas vencem nos próximos 2 dias. Envie lembretes via WhatsApp para evitar inadimplência.`,
        impact: 'medium',
      });
    }

    const overdueRate = installments.length > 0 ? (overdueInstallments.length / installments.length) * 100 : 0;
    if (overdueRate > 15) {
      recommendations.push({
        id: 'credit-policy-review',
        category: 'operational',
        title: 'Revisão da Política de Crédito',
        description: 'Com taxa de inadimplência acima de 15%, recomenda-se: exigir entrada mínima de 20%, limitar parcelamento máximo a 6x, e implementar análise de score antes de aprovar vendas.',
        impact: 'high',
      });
    }

    return recommendations.sort((a, b) => {
      const impactOrder = { high: 3, medium: 2, low: 1 };
      return impactOrder[b.impact] - impactOrder[a.impact];
    });
  }

  static calculateCustomerLifetimeValue(
    customers: Customer[],
    sales: Sale[],
    _installments: Installment[],
    customerScores: CustomerScore[]
  ): CustomerLifetimeValue[] {
    return customers.map(customer => {
      const customerSales = sales.filter(s => s.customer_id === customer.id);
      const score = customerScores.find(s => s.customerId === customer.id);

      const totalRevenue = customerSales.reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
      const avgPurchaseValue = customerSales.length > 0 ? totalRevenue / customerSales.length : 0;

      const firstPurchase = customerSales.sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )[0];

      const daysSinceFirstPurchase = firstPurchase
        ? (Date.now() - new Date(firstPurchase.created_at).getTime()) / (1000 * 60 * 60 * 24)
        : 0;

      const purchaseFrequency = daysSinceFirstPurchase > 0
        ? customerSales.length / (daysSinceFirstPurchase / 30)
        : 0;

      const customerLifespan = daysSinceFirstPurchase / 365;

      const projectedLifespan = score && score.riskLevel === 'low' ? 5 : score?.riskLevel === 'medium' ? 3 : 2;
      const projectedValue = avgPurchaseValue * purchaseFrequency * 12 * projectedLifespan;

      const clv = totalRevenue + projectedValue * 0.7;

      let segment: 'star' | 'question_mark' | 'cash_cow' | 'dog';
      const isHighValue = clv > 5000;
      const isLowRisk = score && score.riskLevel === 'low';

      if (isHighValue && isLowRisk) segment = 'star';
      else if (isHighValue && !isLowRisk) segment = 'question_mark';
      else if (!isHighValue && isLowRisk) segment = 'cash_cow';
      else segment = 'dog';

      return {
        customerId: customer.id,
        clv,
        avgPurchaseValue,
        purchaseFrequency,
        customerLifespan,
        projectedValue,
        segment,
      };
    });
  }

  static calculatePortfolioHealth(
    customers: Customer[],
    sales: Sale[],
    installments: Installment[],
    payments: Payment[],
    customerScores: CustomerScore[]
  ): PortfolioHealth {
    const activeCustomers = customers.filter(c => c.status === 'active').length;

    const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    const avgTicket = sales.length > 0 ? totalRevenue / sales.length : 0;

    const totalDue = installments.reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);
    const totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);
    const paymentRate = totalDue > 0 ? (totalPaid / totalDue) * 100 : 0;

    const overdueInstallments = installments.filter(i => i.status === 'overdue').length;
    const defaultRate = installments.length > 0 ? (overdueInstallments / installments.length) * 100 : 0;

    const highRiskCustomers = customerScores.filter(s => s.riskLevel === 'high');
    const highRiskRevenue = sales
      .filter(s => highRiskCustomers.some(hr => hr.customerId === s.customer_id))
      .reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    const riskConcentration = totalRevenue > 0 ? (highRiskRevenue / totalRevenue) * 100 : 0;

    const revenueByCustomer = customers.map(c => {
      const custSales = sales.filter(s => s.customer_id === c.id);
      return custSales.reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    });
    const avgRevenue = revenueByCustomer.reduce((sum, r) => sum + r, 0) / Math.max(revenueByCustomer.length, 1);
    const variance = revenueByCustomer.reduce((sum, r) => sum + Math.pow(r - avgRevenue, 2), 0) / Math.max(revenueByCustomer.length, 1);
    const standardDeviation = Math.sqrt(variance);
    const diversificationScore = avgRevenue > 0 ? Math.max(0, 100 - (standardDeviation / avgRevenue) * 100) : 0;

    const collectionEfficiency = paymentRate;

    const last30DaysSales = sales.filter(s =>
      new Date(s.created_at) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    ).reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    const previous30DaysSales = sales.filter(s => {
      const date = new Date(s.created_at);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
      return date >= sixtyDaysAgo && date < thirtyDaysAgo;
    }).reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    const growthRate = previous30DaysSales > 0 ? ((last30DaysSales - previous30DaysSales) / previous30DaysSales) * 100 : 0;

    let overallScore = 0;
    overallScore += Math.min(paymentRate, 100) * 0.3;
    overallScore += Math.max(0, 100 - defaultRate * 2) * 0.25;
    overallScore += diversificationScore * 0.2;
    overallScore += Math.max(0, 100 - riskConcentration) * 0.15;
    overallScore += Math.min(Math.max(growthRate + 50, 0), 100) * 0.1;

    let healthLevel: 'excellent' | 'good' | 'warning' | 'critical';
    if (overallScore >= 80) healthLevel = 'excellent';
    else if (overallScore >= 60) healthLevel = 'good';
    else if (overallScore >= 40) healthLevel = 'warning';
    else healthLevel = 'critical';

    return {
      overallScore: Math.round(overallScore),
      healthLevel,
      diversificationScore: Math.round(diversificationScore),
      collectionEfficiency: Math.round(collectionEfficiency),
      growthRate: Math.round(growthRate),
      riskConcentration: Math.round(riskConcentration),
      metrics: {
        activeCustomers,
        avgTicket: Math.round(avgTicket),
        paymentRate: Math.round(paymentRate),
        defaultRate: Math.round(defaultRate),
      },
    };
  }

  static analyzeSeasonality(
    sales: Sale[],
    payments: Payment[]
  ): SeasonalityAnalysis {
    const salesByMonth: { [key: string]: { sales: number; revenue: number } } = {};
    sales.forEach(s => {
      const month = new Date(s.created_at).toLocaleDateString('pt-BR', { month: 'short' });
      if (!salesByMonth[month]) salesByMonth[month] = { sales: 0, revenue: 0 };
      salesByMonth[month].sales++;
      salesByMonth[month].revenue += parseFloat(s.total_amount.toString());
    });

    const salesByWeekday: { [key: string]: { sales: number; revenue: number } } = {};
    sales.forEach(s => {
      const weekday = new Date(s.created_at).toLocaleDateString('pt-BR', { weekday: 'long' });
      if (!salesByWeekday[weekday]) salesByWeekday[weekday] = { sales: 0, revenue: 0 };
      salesByWeekday[weekday].sales++;
      salesByWeekday[weekday].revenue += parseFloat(s.total_amount.toString());
    });

    const paymentsByWeekday: { [key: string]: { payments: number; amount: number } } = {};
    payments.forEach(p => {
      const weekday = new Date(p.payment_date).toLocaleDateString('pt-BR', { weekday: 'long' });
      if (!paymentsByWeekday[weekday]) paymentsByWeekday[weekday] = { payments: 0, amount: 0 };
      paymentsByWeekday[weekday].payments++;
      paymentsByWeekday[weekday].amount += parseFloat(p.amount.toString());
    });

    const bestSalesDay = Object.entries(salesByWeekday)
      .sort((a, b) => b[1].sales - a[1].sales)[0]?.[0] || 'N/A';

    const bestPaymentDay = Object.entries(paymentsByWeekday)
      .sort((a, b) => b[1].amount - a[1].amount)[0]?.[0] || 'N/A';

    const monthRevenues = Object.values(salesByMonth).map(m => m.revenue);
    const avgRevenue = monthRevenues.reduce((sum, r) => sum + r, 0) / Math.max(monthRevenues.length, 1);
    const maxRevenue = Math.max(...monthRevenues, 0);
    const minRevenue = Math.min(...monthRevenues, Infinity);
    const avgVariation = avgRevenue > 0 ? ((maxRevenue - minRevenue) / avgRevenue) * 100 : 0;

    const peakMonth = Object.entries(salesByMonth)
      .sort((a, b) => b[1].revenue - a[1].revenue)[0]?.[0] || 'N/A';
    const lowMonth = Object.entries(salesByMonth)
      .sort((a, b) => a[1].revenue - b[1].revenue)[0]?.[0] || 'N/A';

    return {
      salesByMonth: Object.entries(salesByMonth).map(([month, data]) => ({
        month,
        sales: data.sales,
        revenue: data.revenue,
      })),
      salesByWeekday: Object.entries(salesByWeekday).map(([weekday, data]) => ({
        weekday,
        sales: data.sales,
        revenue: data.revenue,
      })),
      paymentsByWeekday: Object.entries(paymentsByWeekday).map(([weekday, data]) => ({
        weekday,
        payments: data.payments,
        amount: data.amount,
      })),
      bestSalesDay,
      bestPaymentDay,
      seasonalTrends: {
        peak: peakMonth,
        low: lowMonth,
        avgVariation: Math.round(avgVariation),
      },
    };
  }

  static predictDefaultRisk(
    customers: Customer[],
    installments: Installment[],
    customerScores: CustomerScore[]
  ): DefaultPrediction[] {
    const predictions: DefaultPrediction[] = [];

    customerScores.forEach(score => {
      const customer = customers.find(c => c.id === score.customerId);
      if (!customer) return;

      const customerInstallments = installments.filter(i => i.customer_id === customer.id);
      const pendingInstallments = customerInstallments.filter(i => i.status === 'pending');

      let probabilityOfDefault = 0;
      const riskFactors: string[] = [];

      if (score.riskLevel === 'high') {
        probabilityOfDefault += 50;
        riskFactors.push('Score de crédito baixo');
      } else if (score.riskLevel === 'medium') {
        probabilityOfDefault += 25;
      }

      if (score.latePayments > 3) {
        probabilityOfDefault += 20;
        riskFactors.push(`${score.latePayments} pagamentos atrasados`);
      }

      if (score.avgDaysLate > 15) {
        probabilityOfDefault += 15;
        riskFactors.push(`Média de ${Math.round(score.avgDaysLate)} dias de atraso`);
      }

      const hasRecentPurchase = score.lastPurchaseDate &&
        (Date.now() - new Date(score.lastPurchaseDate).getTime()) < (90 * 24 * 60 * 60 * 1000);

      if (!hasRecentPurchase && score.totalPurchases > 0) {
        probabilityOfDefault += 10;
        riskFactors.push('Sem compras recentes');
      }

      const upcomingInstallments = pendingInstallments.filter(i => {
        const dueDate = new Date(i.due_date);
        const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        return dueDate <= thirtyDaysFromNow;
      });

      const estimatedLoss = upcomingInstallments.reduce((sum, i) =>
        sum + parseFloat(i.amount.toString()), 0
      ) * (probabilityOfDefault / 100);

      probabilityOfDefault = Math.min(100, probabilityOfDefault);

      let recommendedAction = '';
      if (probabilityOfDefault >= 70) {
        recommendedAction = 'Bloqueio imediato de novas vendas e cobrança urgente';
      } else if (probabilityOfDefault >= 50) {
        recommendedAction = 'Limitar crédito e intensificar monitoramento';
      } else if (probabilityOfDefault >= 30) {
        recommendedAction = 'Enviar lembretes preventivos de pagamento';
      } else {
        recommendedAction = 'Manter monitoramento regular';
      }

      if (probabilityOfDefault >= 30 && estimatedLoss > 100) {
        predictions.push({
          customerId: customer.id,
          customerName: customer.name,
          probabilityOfDefault: Math.round(probabilityOfDefault),
          riskFactors,
          recommendedAction,
          estimatedLoss,
        });
      }
    });

    return predictions.sort((a, b) => b.probabilityOfDefault - a.probabilityOfDefault);
  }

  static analyzePaymentBehavior(
    customers: Customer[],
    installments: Installment[],
    _payments: Payment[]
  ): PaymentBehavior[] {
    return customers.map(customer => {
      const customerInstallments = installments.filter(i => i.customer_id === customer.id);
      const paidInstallments = customerInstallments.filter(i => i.status === 'paid' && i.paid_date);

      const daysOfMonth: number[] = [];
      const paymentDeltas: number[] = [];

      paidInstallments.forEach(inst => {
        if (inst.paid_date) {
          const paidDate = new Date(inst.paid_date);
          const dueDate = new Date(inst.due_date);
          daysOfMonth.push(paidDate.getDate());

          const delta = Math.floor((paidDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
          paymentDeltas.push(delta);
        }
      });

      const avgDayOfMonth = daysOfMonth.length > 0
        ? daysOfMonth.reduce((sum, d) => sum + d, 0) / daysOfMonth.length
        : 0;

      const variance = daysOfMonth.length > 0
        ? daysOfMonth.reduce((sum, d) => sum + Math.pow(d - avgDayOfMonth, 2), 0) / daysOfMonth.length
        : 0;
      const standardDeviation = Math.sqrt(variance);
      const paymentConsistency = avgDayOfMonth > 0 ? Math.max(0, 100 - (standardDeviation / avgDayOfMonth) * 100) : 0;

      const weekdayCounts: { [key: string]: number } = {};
      paidInstallments.forEach(inst => {
        if (inst.paid_date) {
          const weekday = new Date(inst.paid_date).toLocaleDateString('pt-BR', { weekday: 'long' });
          weekdayCounts[weekday] = (weekdayCounts[weekday] || 0) + 1;
        }
      });
      const preferredPaymentDay = Object.entries(weekdayCounts)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

      const earlyPayments = paymentDeltas.filter(d => d < 0).length;
      const latePayments = paymentDeltas.filter(d => d > 0).length;
      const totalPayments = paymentDeltas.length;

      const earlyPaymentRate = totalPayments > 0 ? (earlyPayments / totalPayments) * 100 : 0;
      const latePaymentRate = totalPayments > 0 ? (latePayments / totalPayments) * 100 : 0;

      let behaviorType: 'early_payer' | 'on_time' | 'late_payer' | 'inconsistent';
      if (earlyPaymentRate > 50) behaviorType = 'early_payer';
      else if (latePaymentRate > 50) behaviorType = 'late_payer';
      else if (paymentConsistency > 70) behaviorType = 'on_time';
      else behaviorType = 'inconsistent';

      return {
        customerId: customer.id,
        customerName: customer.name,
        avgDayOfMonth: Math.round(avgDayOfMonth),
        paymentConsistency: Math.round(paymentConsistency),
        preferredPaymentDay,
        earlyPaymentRate: Math.round(earlyPaymentRate),
        latePaymentRate: Math.round(latePaymentRate),
        behaviorType,
      };
    }).filter(b => b.avgDayOfMonth > 0);
  }

  static analyzeDefaultPattern(installments: Installment[]): {
    totalInstallments: number;
    overdueInstallments: number;
    defaultRate: number;
    avgDaysOverdue: number;
    overdueByMonth: { month: string; count: number }[];
  } {
    const overdueInstallments = installments.filter(i => i.status === 'overdue');
    const defaultRate = installments.length > 0 ? (overdueInstallments.length / installments.length) * 100 : 0;

    let totalDaysOverdue = 0;
    overdueInstallments.forEach(i => {
      const dueDate = new Date(i.due_date);
      const today = new Date();
      const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      totalDaysOverdue += daysOverdue;
    });

    const avgDaysOverdue = overdueInstallments.length > 0 ? totalDaysOverdue / overdueInstallments.length : 0;

    const overdueByMonth: { [key: string]: number } = {};
    overdueInstallments.forEach(i => {
      const month = new Date(i.due_date).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      overdueByMonth[month] = (overdueByMonth[month] || 0) + 1;
    });

    return {
      totalInstallments: installments.length,
      overdueInstallments: overdueInstallments.length,
      defaultRate,
      avgDaysOverdue,
      overdueByMonth: Object.entries(overdueByMonth).map(([month, count]) => ({ month, count })),
    };
  }
}
