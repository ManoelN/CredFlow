import { Customer, Sale, Installment, Payment } from '../types';
import { CustomerScore, PortfolioHealth, DefaultPrediction, PaymentBehavior } from './intelligence';

export interface AIInsight {
  id: string;
  category: 'risk' | 'opportunity' | 'action' | 'alert';
  title: string;
  situation: string;
  reasoning: string;
  consequence: string;
  recommendations: string[];
  priority: 'critical' | 'high' | 'medium' | 'low';
  estimatedImpact?: string;
  affectedCustomers?: string[];
}

export interface AIPortfolioAnalysis {
  overallAssessment: string;
  criticalAlerts: AIInsight[];
  opportunities: AIInsight[];
  actionPlan: AIInsight[];
  prioritizedCustomers: {
    customerId: string;
    customerName: string;
    priority: 'critical' | 'high' | 'medium';
    reason: string;
    suggestedAction: string;
    potentialLoss: number;
  }[];
}

export class AIAdvisorService {
  static generatePortfolioAnalysis(
    portfolioHealth: PortfolioHealth,
    _customerScores: CustomerScore[],
    defaultPredictions: DefaultPrediction[],
    paymentBehavior: PaymentBehavior[],
    customers: Customer[],
    sales: Sale[],
    installments: Installment[],
    payments: Payment[]
  ): AIPortfolioAnalysis {
    const insights: AIInsight[] = [];

    const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.total_amount.toString()), 0);
    const totalDue = installments.reduce((sum, i) => sum + parseFloat(i.amount.toString()), 0);
    const totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount.toString()), 0);
    const pendingAmount = totalDue - totalPaid;

    let overallAssessment = '';
    if (portfolioHealth.healthLevel === 'excellent') {
      overallAssessment = `Sua carteira está em excelente estado com score ${portfolioHealth.overallScore}/100. A gestão está eficiente, com baixa inadimplência e bom crescimento. Continue monitorando os indicadores e foque em expandir com segurança.`;
    } else if (portfolioHealth.healthLevel === 'good') {
      overallAssessment = `Sua carteira apresenta score ${portfolioHealth.overallScore}/100, indicando boa saúde financeira. Existem pontos de atenção que podem ser melhorados para otimizar resultados e reduzir riscos.`;
    } else if (portfolioHealth.healthLevel === 'warning') {
      overallAssessment = `⚠️ ATENÇÃO: Score ${portfolioHealth.overallScore}/100 indica situação de alerta. Há concentração de risco ou queda na eficiência de cobrança. Ações imediatas são necessárias para evitar deterioração.`;
    } else {
      overallAssessment = `🚨 CRÍTICO: Score ${portfolioHealth.overallScore}/100. Sua carteira está em situação crítica com alta inadimplência ou concentração de risco. É fundamental agir imediatamente para recuperar controle e evitar perdas maiores.`;
    }

    if (portfolioHealth.metrics.defaultRate > 20) {
      insights.push({
        id: 'high-default-rate',
        category: 'alert',
        title: '🚨 Taxa de Inadimplência Crítica',
        situation: `Sua inadimplência está em ${portfolioHealth.metrics.defaultRate}%, muito acima do aceitável (máximo 10%). Isso significa que 1 a cada ${Math.round(100 / portfolioHealth.metrics.defaultRate)} parcelas não está sendo paga.`,
        reasoning: 'Possíveis causas: (1) Análise de crédito frouxa ao conceder vendas parceladas, (2) Falta de cobrança preventiva antes do vencimento, (3) Clientes de alto risco recebendo muito crédito, (4) Perfil inadequado de clientes.',
        consequence: `Se continuar nesse ritmo, você pode perder até R$ ${(pendingAmount * 0.3).toFixed(2)} em calotes nos próximos 6 meses. Além disso, seu fluxo de caixa ficará comprometido e você terá dificuldade para crescer.`,
        recommendations: [
          '🛑 Bloqueie IMEDIATAMENTE novas vendas parceladas para clientes com score abaixo de 40',
          '📞 Intensifique cobrança ativa: ligue para todos com mais de 3 dias de atraso',
          '💰 Ofereça desconto de 10-15% para pagamento à vista das parcelas em atraso',
          '📊 Revise sua política: exija entrada mínima de 30% e limite parcelamento a 6x',
          '✅ Priorize cobrança dos top 10 maiores devedores (regra 80/20)'
        ],
        priority: 'critical',
        estimatedImpact: `Reduzir inadimplência para 10% pode recuperar R$ ${(pendingAmount * 0.2).toFixed(2)}`,
      });
    } else if (portfolioHealth.metrics.defaultRate > 10) {
      insights.push({
        id: 'moderate-default-rate',
        category: 'risk',
        title: '⚠️ Inadimplência Acima do Ideal',
        situation: `Inadimplência de ${portfolioHealth.metrics.defaultRate}% está acima do ideal (5-10%). Ainda controlável, mas precisa de atenção.`,
        reasoning: 'Provavelmente você está aprovando vendas para clientes limítrofes ou não fazendo cobrança preventiva suficiente. O risco está aumentando gradualmente.',
        consequence: 'Se não agir, pode atingir 15-20% em 3 meses e comprometer seriamente seu capital de giro.',
        recommendations: [
          '📱 Implemente lembretes automáticos via WhatsApp 2 dias antes do vencimento',
          '🎯 Foque em clientes com 2-3 atrasos: ainda é tempo de reverter',
          '📈 Aumente entrada mínima para 20% em vendas acima de 6x',
          '✂️ Reduza limite de crédito dos clientes médio-risco em 30%'
        ],
        priority: 'high',
        estimatedImpact: `Baixar para 8% pode liberar R$ ${(pendingAmount * 0.05).toFixed(2)} no caixa`,
      });
    }

    if (portfolioHealth.riskConcentration > 30) {
      insights.push({
        id: 'risk-concentration',
        category: 'risk',
        title: '⚠️ Concentração de Risco Perigosa',
        situation: `${portfolioHealth.riskConcentration}% do seu faturamento está concentrado em clientes de alto risco. Isso é como ter todos os ovos na mesma cesta quebrada.`,
        reasoning: 'Você está dependendo demais de clientes que têm histórico ruim de pagamento. Se eles falharem ao mesmo tempo, o impacto será devastador.',
        consequence: `Risco de perda concentrada de até R$ ${(totalRevenue * portfolioHealth.riskConcentration / 100 * 0.3).toFixed(2)} caso esses clientes entrem em inadimplência.`,
        recommendations: [
          '🚫 Bloqueie novos créditos para clientes de alto risco até regularizarem',
          '💡 Busque diversificar: atraia novos clientes com perfil de baixo risco',
          '📉 Reduza gradualmente o limite dos clientes problemáticos',
          '🎁 Ofereça incentivos para pagamento antecipado desses clientes'
        ],
        priority: 'high',
        estimatedImpact: 'Reduzir concentração para 15% aumenta segurança e previsibilidade',
      });
    }

    if (portfolioHealth.collectionEfficiency < 70) {
      insights.push({
        id: 'low-collection-efficiency',
        category: 'action',
        title: '📉 Eficiência de Cobrança Baixa',
        situation: `Você está recebendo apenas ${portfolioHealth.collectionEfficiency}% do que deveria. De cada R$ 100 que tem a receber, só entram R$ ${portfolioHealth.collectionEfficiency}.`,
        reasoning: 'Isso indica que sua cobrança é passiva demais, os clientes não sentem urgência de pagar, ou você está vendendo para quem não consegue honrar compromissos.',
        consequence: `Seu fluxo de caixa está travado. Você tem R$ ${pendingAmount.toFixed(2)} parado que deveria estar girando no negócio.`,
        recommendations: [
          '📞 Estruture cobrança ativa: contato no dia do vencimento',
          '💳 Facilite pagamento: PIX, link de pagamento, cartão',
          '⏰ Cobre no melhor horário: manhã para pessoa física, tarde para comerciantes',
          '🤝 Ofereça negociação rápida para quem está atrasado',
          '🎯 Use os dados de comportamento de pagamento para personalizar abordagem'
        ],
        priority: 'high',
        estimatedImpact: `Aumentar para 85% pode liberar R$ ${(pendingAmount * 0.15).toFixed(2)} imediatamente`,
      });
    }

    if (portfolioHealth.growthRate < -10) {
      insights.push({
        id: 'negative-growth',
        category: 'alert',
        title: '📉 Queda nas Vendas',
        situation: `Suas vendas caíram ${Math.abs(portfolioHealth.growthRate)}% no último mês. Você está vendendo menos que antes.`,
        reasoning: 'Possíveis causas: (1) Bloqueou muitos clientes por inadimplência, (2) Perdeu competitividade, (3) Sazonalidade, (4) Problema operacional ou de divulgação.',
        consequence: 'Se a queda continuar, seu faturamento pode cair 30-50% em 3 meses, comprometendo a viabilidade do negócio.',
        recommendations: [
          '🔍 Analise causas: compare com mês anterior e identifique mudanças',
          '🎯 Recupere clientes bons que foram bloqueados indevidamente',
          '📣 Invista em divulgação: promoções, redes sociais, boca a boca',
          '💡 Revise política de crédito: pode estar restritiva demais',
          '📊 Use análise de CLV para identificar melhores clientes e foque neles'
        ],
        priority: 'critical',
        estimatedImpact: 'Reverter para crescimento de 5% pode gerar R$ mais faturamento mensal',
      });
    } else if (portfolioHealth.growthRate > 20 && portfolioHealth.metrics.defaultRate > 12) {
      insights.push({
        id: 'risky-growth',
        category: 'risk',
        title: '⚠️ Crescimento Arriscado',
        situation: `Você está crescendo ${portfolioHealth.growthRate}% ao mês, mas sua inadimplência também subiu para ${portfolioHealth.metrics.defaultRate}%. Crescimento sem controle.`,
        reasoning: 'Você está aprovando vendas sem análise criteriosa para bater meta de faturamento. Isso gera crescimento insustentável e perigoso.',
        consequence: 'Em 6 meses você pode ter um faturamento 50% maior, mas com 30% de inadimplência. Crescer para quebrar.',
        recommendations: [
          '⚖️ Equilibre crescimento e qualidade: cresça 10% com inadimplência abaixo de 8%',
          '🔍 Implante análise de crédito antes de aprovar vendas grandes',
          '📊 Use score de crédito: só aprove clientes com score acima de 50',
          '💰 Exija entrada maior para novos clientes (mínimo 30%)',
          '📈 Prefira crescer com clientes existentes de baixo risco'
        ],
        priority: 'high',
        estimatedImpact: 'Crescimento sustentável é mais lucrativo que crescimento arriscado',
      });
    }

    if (portfolioHealth.diversificationScore < 50) {
      insights.push({
        id: 'low-diversification',
        category: 'opportunity',
        title: '💡 Oportunidade: Diversificar Carteira',
        situation: `Seu score de diversificação é ${portfolioHealth.diversificationScore}/100. Você depende muito de poucos clientes grandes.`,
        reasoning: 'Uma carteira diversificada é mais segura. Se um cliente grande falhar, o impacto será proporcional.',
        consequence: 'Risco de perda concentrada caso um dos principais clientes entre em inadimplência.',
        recommendations: [
          '🎯 Busque mais clientes de ticket médio ao invés de poucos grandes',
          '📣 Faça campanhas para atrair variedade de perfis',
          '💰 Ofereça condições atrativas para novos clientes qualificados',
          '📊 Use análise CLV para identificar segmentos sub-explorados'
        ],
        priority: 'medium',
        estimatedImpact: 'Diversificação reduz risco e aumenta estabilidade do fluxo de caixa',
      });
    }

    const earlyPayers = paymentBehavior.filter(b => b.behaviorType === 'early_payer');
    if (earlyPayers.length > 5) {
      insights.push({
        id: 'reward-early-payers',
        category: 'opportunity',
        title: '💡 Oportunidade: Premiar Bons Pagadores',
        situation: `Você tem ${earlyPayers.length} clientes que pagam antecipado consistentemente. Eles são ouro!`,
        reasoning: 'Clientes que pagam antes do vencimento merecem ser recompensados. Isso fortalece relacionamento e incentiva comportamento positivo.',
        consequence: 'Se não valorizar, pode perder esses clientes para concorrentes que oferecem melhores condições.',
        recommendations: [
          '🎁 Ofereça 5% desconto para pagamento antecipado',
          '⭐ Crie programa VIP: limite maior e mais parcelas para bons pagadores',
          '📧 Envie mensagem personalizada agradecendo pontualidade',
          '💳 Dê prioridade no atendimento e condições exclusivas',
          '📈 Aumente gradualmente limite desses clientes'
        ],
        priority: 'medium',
        estimatedImpact: `Manter ${earlyPayers.length} clientes VIP pode gerar R$ ${(earlyPayers.length * 200).toFixed(2)} extras por mês`,
        affectedCustomers: earlyPayers.slice(0, 5).map(e => e.customerName),
      });
    }

    const latePayers = paymentBehavior.filter(b => b.behaviorType === 'late_payer');
    if (latePayers.length > 0) {
      insights.push({
        id: 'address-late-payers',
        category: 'action',
        title: '📞 Ação: Abordar Pagadores Crônicos Atrasados',
        situation: `${latePayers.length} clientes pagam sistematicamente atrasado. Eles estão te usando como banco sem juros.`,
        reasoning: 'Esses clientes sabem que você não toma ação, então não têm incentivo para pagar em dia. Você está financiando eles de graça.',
        consequence: `Perda de liquidez e risco crescente. Em 1 ano você pode ter R$ ${(latePayers.length * 150).toFixed(2)} parados sem retorno.`,
        recommendations: [
          '⚠️ Aplique multa e juros de mora conforme lei (2% + 1% ao mês)',
          '🚫 Reduza limite de crédito desses clientes em 50%',
          '📱 Ligue 1 dia ANTES do vencimento para reforçar compromisso',
          '💰 Ofereça desconto apenas para pagamento antecipado (inverter incentivo)',
          '🔒 Bloqueie novas vendas até regularizar atrasos'
        ],
        priority: 'high',
        estimatedImpact: `Corrigir comportamento de ${latePayers.length} clientes pode melhorar fluxo de caixa`,
        affectedCustomers: latePayers.slice(0, 5).map(l => l.customerName),
      });
    }

    const criticalAlerts = insights.filter(i => i.category === 'alert' || i.priority === 'critical');
    const opportunities = insights.filter(i => i.category === 'opportunity');
    const actionPlan = insights.filter(i => i.category === 'action' || (i.priority === 'high' && i.category === 'risk'));

    const prioritizedCustomers = defaultPredictions.slice(0, 10).map(pred => {
      return {
        customerId: pred.customerId,
        customerName: pred.customerName,
        priority: pred.probabilityOfDefault >= 70 ? 'critical' as const :
                  pred.probabilityOfDefault >= 50 ? 'high' as const : 'medium' as const,
        reason: pred.riskFactors.join(', '),
        suggestedAction: pred.recommendedAction,
        potentialLoss: pred.estimatedLoss,
      };
    });

    return {
      overallAssessment,
      criticalAlerts,
      opportunities,
      actionPlan,
      prioritizedCustomers,
    };
  }
}
