export interface BusinessMetric {
  date: string;
  cash_balance: number;
  daily_sales: number;
  daily_costs: number;
  daily_losses: number;
  fixed_costs_monthly: number;
  inventory_value: number;
}

export interface Prediction {
  date: string;
  predicted_cash: number;
  system_state: 'stable' | 'warning' | 'unstable';
  days_until_collapse: number | null;
}

export interface Simulation {
  name: string;
  price_change_percent: number;
  cost_change_percent: number;
  loss_change_percent: number;
  predictions: Prediction[];
  impact_summary: {
    original_final_cash: number;
    simulated_final_cash: number;
    improvement: number;
    improvement_percent: number;
  };
}

export interface Recommendation {
  type: 'reduce_losses' | 'reduce_costs' | 'increase_sales' | 'structural_alert';
  priority: 'high' | 'medium' | 'low';
  message: string;
  impact_estimate: number;
}

export class PhysicalBusinessModel {
  private metrics: BusinessMetric[];

  constructor(metrics: BusinessMetric[]) {
    this.metrics = metrics.sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }

  calculateAverageDailyFlow(): {
    avgSales: number;
    avgCosts: number;
    avgLosses: number;
    avgNetFlow: number;
  } {
    if (this.metrics.length === 0) {
      return { avgSales: 0, avgCosts: 0, avgLosses: 0, avgNetFlow: 0 };
    }

    const total = this.metrics.reduce(
      (acc, m) => ({
        sales: acc.sales + m.daily_sales,
        costs: acc.costs + m.daily_costs,
        losses: acc.losses + m.daily_losses,
      }),
      { sales: 0, costs: 0, losses: 0 }
    );

    const avgSales = total.sales / this.metrics.length;
    const avgCosts = total.costs / this.metrics.length;
    const avgLosses = total.losses / this.metrics.length;
    const avgNetFlow = avgSales - avgCosts - avgLosses;

    return { avgSales, avgCosts, avgLosses, avgNetFlow };
  }

  determineSystemState(netFlow: number, currentCash: number): 'stable' | 'warning' | 'unstable' {
    if (netFlow > currentCash * 0.05) {
      return 'stable';
    } else if (netFlow < 0 && Math.abs(netFlow) < currentCash * 0.1) {
      return 'warning';
    } else if (netFlow < 0) {
      return 'unstable';
    } else {
      return 'warning';
    }
  }

  calculateDaysUntilCollapse(currentCash: number, avgNetFlow: number): number | null {
    if (avgNetFlow >= 0) {
      return null;
    }

    const days = Math.floor(currentCash / Math.abs(avgNetFlow));
    return days > 0 ? days : 0;
  }

  predictFuture(days: number): Prediction[] {
    if (this.metrics.length === 0) {
      return [];
    }

    const lastMetric = this.metrics[this.metrics.length - 1];
    const { avgSales, avgCosts, avgLosses, avgNetFlow } = this.calculateAverageDailyFlow();

    const predictions: Prediction[] = [];
    let currentCash = lastMetric.cash_balance;
    const startDate = new Date(lastMetric.date);

    for (let i = 1; i <= days; i++) {
      const predictionDate = new Date(startDate);
      predictionDate.setDate(predictionDate.getDate() + i);

      currentCash += avgNetFlow;

      const systemState = this.determineSystemState(avgNetFlow, currentCash);
      const daysUntilCollapse = this.calculateDaysUntilCollapse(currentCash, avgNetFlow);

      predictions.push({
        date: predictionDate.toISOString().split('T')[0],
        predicted_cash: Math.max(0, currentCash),
        system_state: systemState,
        days_until_collapse: daysUntilCollapse,
      });

      if (currentCash <= 0) {
        break;
      }
    }

    return predictions;
  }

  simulateScenario(
    priceChangePercent: number,
    costChangePercent: number,
    lossChangePercent: number,
    days: number
  ): Simulation {
    if (this.metrics.length === 0) {
      return {
        name: 'Simulação',
        price_change_percent: priceChangePercent,
        cost_change_percent: costChangePercent,
        loss_change_percent: lossChangePercent,
        predictions: [],
        impact_summary: {
          original_final_cash: 0,
          simulated_final_cash: 0,
          improvement: 0,
          improvement_percent: 0,
        },
      };
    }

    const lastMetric = this.metrics[this.metrics.length - 1];
    const { avgSales, avgCosts, avgLosses } = this.calculateAverageDailyFlow();

    const newAvgSales = avgSales * (1 + priceChangePercent / 100);
    const newAvgCosts = avgCosts * (1 + costChangePercent / 100);
    const newAvgLosses = avgLosses * (1 + lossChangePercent / 100);
    const newAvgNetFlow = newAvgSales - newAvgCosts - newAvgLosses;

    const predictions: Prediction[] = [];
    let currentCash = lastMetric.cash_balance;
    const startDate = new Date(lastMetric.date);

    for (let i = 1; i <= days; i++) {
      const predictionDate = new Date(startDate);
      predictionDate.setDate(predictionDate.getDate() + i);

      currentCash += newAvgNetFlow;

      const systemState = this.determineSystemState(newAvgNetFlow, currentCash);
      const daysUntilCollapse = this.calculateDaysUntilCollapse(currentCash, newAvgNetFlow);

      predictions.push({
        date: predictionDate.toISOString().split('T')[0],
        predicted_cash: Math.max(0, currentCash),
        system_state: systemState,
        days_until_collapse: daysUntilCollapse,
      });

      if (currentCash <= 0) {
        break;
      }
    }

    const originalPredictions = this.predictFuture(days);
    const originalFinalCash = originalPredictions[originalPredictions.length - 1]?.predicted_cash || 0;
    const simulatedFinalCash = predictions[predictions.length - 1]?.predicted_cash || 0;
    const improvement = simulatedFinalCash - originalFinalCash;
    const improvementPercent = originalFinalCash !== 0
      ? (improvement / originalFinalCash) * 100
      : 0;

    return {
      name: this.generateSimulationName(priceChangePercent, costChangePercent, lossChangePercent),
      price_change_percent: priceChangePercent,
      cost_change_percent: costChangePercent,
      loss_change_percent: lossChangePercent,
      predictions,
      impact_summary: {
        original_final_cash: originalFinalCash,
        simulated_final_cash: simulatedFinalCash,
        improvement,
        improvement_percent: improvementPercent,
      },
    };
  }

  private generateSimulationName(
    priceChange: number,
    costChange: number,
    lossChange: number
  ): string {
    const parts: string[] = [];

    if (priceChange !== 0) {
      parts.push(`Preço ${priceChange > 0 ? '+' : ''}${priceChange}%`);
    }
    if (costChange !== 0) {
      parts.push(`Custos ${costChange > 0 ? '+' : ''}${costChange}%`);
    }
    if (lossChange !== 0) {
      parts.push(`Perdas ${lossChange > 0 ? '+' : ''}${lossChange}%`);
    }

    return parts.length > 0 ? parts.join(', ') : 'Cenário Base';
  }

  generateRecommendations(): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const { avgSales, avgCosts, avgLosses, avgNetFlow } = this.calculateAverageDailyFlow();

    if (avgSales === 0) {
      return recommendations;
    }

    const lossesPercent = (avgLosses / avgSales) * 100;
    if (lossesPercent > 10) {
      const impactEstimate = avgLosses * 0.5 * 30;
      recommendations.push({
        type: 'reduce_losses',
        priority: 'high',
        message: `Suas perdas representam ${lossesPercent.toFixed(1)}% das vendas. Reduzindo perdas em 50%, você economizaria R$ ${impactEstimate.toFixed(2)} por mês.`,
        impact_estimate: impactEstimate,
      });
    }

    const costsPercent = (avgCosts / avgSales) * 100;
    if (costsPercent > 70) {
      const impactEstimate = avgCosts * 0.1 * 30;
      recommendations.push({
        type: 'reduce_costs',
        priority: 'high',
        message: `Seus custos representam ${costsPercent.toFixed(1)}% das vendas. Reduzindo custos em 10%, você economizaria R$ ${impactEstimate.toFixed(2)} por mês.`,
        impact_estimate: impactEstimate,
      });
    }

    if (avgNetFlow < 0) {
      const impactEstimate = avgSales * 0.1 * 30;
      recommendations.push({
        type: 'increase_sales',
        priority: 'high',
        message: `Seu fluxo de caixa está negativo. Aumentando as vendas em 10%, você teria R$ ${impactEstimate.toFixed(2)} a mais por mês.`,
        impact_estimate: impactEstimate,
      });
    }

    if (avgNetFlow < avgSales * 0.05 && avgNetFlow > 0) {
      recommendations.push({
        type: 'structural_alert',
        priority: 'medium',
        message: 'Sua margem de lucro está muito baixa. Considere revisar sua estratégia de precificação e controle de custos.',
        impact_estimate: 0,
      });
    }

    return recommendations;
  }

  calculateHealthScore(): {
    score: number;
    factors: {
      cashFlow: number;
      profitMargin: number;
      lossControl: number;
      sustainability: number;
    };
  } {
    const { avgSales, avgCosts, avgLosses, avgNetFlow } = this.calculateAverageDailyFlow();

    if (avgSales === 0) {
      return {
        score: 0,
        factors: {
          cashFlow: 0,
          profitMargin: 0,
          lossControl: 0,
          sustainability: 0,
        },
      };
    }

    const cashFlowScore = avgNetFlow > 0
      ? Math.min(100, (avgNetFlow / avgSales) * 100 * 10)
      : 0;

    const profitMargin = ((avgSales - avgCosts - avgLosses) / avgSales) * 100;
    const profitMarginScore = Math.max(0, Math.min(100, profitMargin * 5));

    const lossPercent = (avgLosses / avgSales) * 100;
    const lossControlScore = Math.max(0, 100 - lossPercent * 5);

    const currentCash = this.metrics[this.metrics.length - 1]?.cash_balance || 0;
    const daysUntilCollapse = this.calculateDaysUntilCollapse(currentCash, avgNetFlow);
    const sustainabilityScore = daysUntilCollapse === null
      ? 100
      : Math.min(100, (daysUntilCollapse / 30) * 100);

    const totalScore = (
      cashFlowScore * 0.3 +
      profitMarginScore * 0.3 +
      lossControlScore * 0.2 +
      sustainabilityScore * 0.2
    );

    return {
      score: Math.round(totalScore),
      factors: {
        cashFlow: Math.round(cashFlowScore),
        profitMargin: Math.round(profitMarginScore),
        lossControl: Math.round(lossControlScore),
        sustainability: Math.round(sustainabilityScore),
      },
    };
  }
}
