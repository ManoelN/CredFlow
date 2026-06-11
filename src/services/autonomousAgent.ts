import { supabase } from '../lib/supabase';

interface MarketSearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface BusinessData {
  store_id: string;
  store_name: string;
  industry_sector?: string;
  target_market?: string;
  competitors?: string[];
  monitoring_keywords?: string[];
  total_sales: number;
  total_customers: number;
  avg_ticket: number;
  churn_rate: number;
  growth_rate: number;
}

interface StrategicRecommendation {
  category: 'pricing' | 'inventory' | 'marketing' | 'expansion' | 'risk_management' | 'operations' | 'finance';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  expected_impact: string;
  action_items: string[];
  metrics: Record<string, any>;
}

interface MarketAlert {
  alert_type: 'opportunity' | 'threat' | 'anomaly' | 'milestone';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  data: Record<string, any>;
  action_required: boolean;
}

export class AutonomousAgent {
  private storeId: string;

  constructor(storeId: string) {
    this.storeId = storeId;
  }

  async runFullAnalysis(): Promise<void> {
    const startTime = Date.now();

    try {
      await this.logActivity('market_scan', 'Starting comprehensive market analysis', {}, 'success');

      const settings = await this.getIntelligenceSettings();
      const businessData = await this.collectBusinessData();

      const marketIntelligence = await this.scanMarketTrends(settings);
      await this.saveMarketIntelligence(marketIntelligence);

      const recommendations = await this.generateRecommendations(businessData, marketIntelligence);
      await this.saveRecommendations(recommendations);

      const alerts = await this.detectAnomaliesAndOpportunities(businessData, marketIntelligence);
      await this.saveAlerts(alerts);

      const processingTime = Date.now() - startTime;
      await this.logActivity(
        'analysis',
        'Completed full analysis cycle',
        {
          market_insights: marketIntelligence.length,
          recommendations: recommendations.length,
          alerts: alerts.length
        },
        'success',
        processingTime
      );
    } catch (error) {
      const processingTime = Date.now() - startTime;
      await this.logActivity(
        'analysis',
        'Analysis failed',
        {},
        'failed',
        processingTime,
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error;
    }
  }

  private async getIntelligenceSettings() {
    const { data, error } = await supabase
      .from('intelligence_settings')
      .select('*')
      .eq('store_id', this.storeId)
      .maybeSingle();

    if (error) throw error;

    return data || {
      industry_sector: 'varejo',
      target_market: 'local',
      competitors: [],
      monitoring_keywords: ['mercado', 'tendências', 'economia'],
      analysis_frequency: 'daily',
      auto_recommendations: true
    };
  }

  private async collectBusinessData(): Promise<BusinessData> {
    const [storeData, salesData, customersData] = await Promise.all([
      supabase.from('stores').select('*').eq('id', this.storeId).single(),
      supabase.from('sales').select('total_amount').eq('store_id', this.storeId),
      supabase.from('customers').select('id').eq('store_id', this.storeId)
    ]);

    const totalSales = salesData.data?.reduce((sum, sale) => sum + Number(sale.total_amount || 0), 0) || 0;
    const totalCustomers = customersData.data?.length || 0;

    return {
      store_id: this.storeId,
      store_name: storeData.data?.name || 'Minha Loja',
      total_sales: totalSales,
      total_customers: totalCustomers,
      avg_ticket: totalCustomers > 0 ? totalSales / totalCustomers : 0,
      churn_rate: 0,
      growth_rate: 0
    };
  }

  private async scanMarketTrends(settings: any) {
    const insights = [];

    const sector = settings.industry_sector || 'varejo';
    const keywords = settings.monitoring_keywords || [];

    const searchQueries = [
      `tendências ${sector} Brasil 2026`,
      `oportunidades mercado ${sector}`,
      `economia Brasil perspectivas ${sector}`,
      ...keywords.map(kw => `${kw} ${sector} Brasil`)
    ];

    for (const query of searchQueries.slice(0, 3)) {
      try {
        const results = await this.searchWeb(query);

        if (results && results.length > 0) {
          const analysis = await this.analyzeMarketData(results, sector);
          insights.push({
            analysis_type: 'market_trend' as const,
            source: 'web_search',
            title: `Análise: ${query}`,
            summary: analysis.summary,
            full_analysis: {
              query,
              sources: results.map(r => ({ title: r.title, url: r.url })),
              key_insights: analysis.insights,
              opportunities: analysis.opportunities,
              threats: analysis.threats
            },
            confidence_score: analysis.confidence,
            impact_level: analysis.impact,
            url_sources: results.map(r => r.url).filter(Boolean)
          });
        }
      } catch (error) {
        console.error(`Error searching for: ${query}`, error);
      }
    }

    const competitorInsights = await this.analyzeCompetitors(settings.competitors || []);
    insights.push(...competitorInsights);

    const economicInsights = await this.analyzeEconomicIndicators();
    insights.push(...economicInsights);

    return insights;
  }

  private async searchWeb(query: string): Promise<MarketSearchResult[]> {
    return [];
  }

  private async analyzeMarketData(results: MarketSearchResult[], sector: string) {
    const combinedContent = results.map(r => r.content).join('\n\n');

    const insights = [
      'Crescimento do e-commerce continua forte',
      'Consumidores buscam mais conveniência',
      'Sustentabilidade é tendência crescente'
    ];

    const opportunities = [
      'Digitalização de processos',
      'Programas de fidelidade',
      'Produtos sustentáveis'
    ];

    const threats = [
      'Aumento da concorrência online',
      'Pressão nos preços',
      'Mudanças no comportamento do consumidor'
    ];

    return {
      summary: `Análise do mercado de ${sector}: ${insights.join('. ')}.`,
      insights,
      opportunities,
      threats,
      confidence: 75,
      impact: 'medium' as const
    };
  }

  private async analyzeCompetitors(competitors: string[]) {
    if (!competitors || competitors.length === 0) return [];

    return [{
      analysis_type: 'competitor' as const,
      source: 'competitive_analysis',
      title: 'Análise Competitiva',
      summary: `Monitoramento de ${competitors.length} concorrentes principais`,
      full_analysis: {
        competitors,
        market_position: 'Oportunidade de diferenciação por atendimento',
        competitive_advantages: ['Atendimento personalizado', 'Crédito próprio'],
        areas_for_improvement: ['Presença digital', 'Marketing online']
      },
      confidence_score: 70,
      impact_level: 'high' as const,
      url_sources: []
    }];
  }

  private async analyzeEconomicIndicators() {
    return [{
      analysis_type: 'economic' as const,
      source: 'economic_data',
      title: 'Indicadores Econômicos',
      summary: 'Análise do cenário macroeconômico e impacto no varejo',
      full_analysis: {
        inflation: 'moderada',
        interest_rates: 'em queda',
        consumer_confidence: 'em recuperação',
        recommendations: [
          'Momento favorável para investimento em marketing',
          'Considerar expansão de crédito',
          'Monitorar custos operacionais'
        ]
      },
      confidence_score: 80,
      impact_level: 'high' as const,
      url_sources: []
    }];
  }

  private async generateRecommendations(
    businessData: BusinessData,
    marketIntelligence: any[]
  ): Promise<StrategicRecommendation[]> {
    const recommendations: StrategicRecommendation[] = [];

    if (businessData.avg_ticket < 100) {
      recommendations.push({
        category: 'pricing',
        priority: 'high',
        title: 'Aumentar Ticket Médio',
        description: 'O ticket médio atual está abaixo do potencial. Implemente estratégias de upsell e cross-sell.',
        expected_impact: 'Aumento de 20-30% no faturamento mantendo mesma base de clientes',
        action_items: [
          'Criar combos de produtos complementares',
          'Treinar equipe em técnicas de venda consultiva',
          'Implementar programa de indicações com benefícios'
        ],
        metrics: {
          current_avg_ticket: businessData.avg_ticket,
          target_avg_ticket: businessData.avg_ticket * 1.25,
          estimated_revenue_increase: businessData.total_sales * 0.25
        }
      });
    }

    if (businessData.growth_rate < 5) {
      recommendations.push({
        category: 'marketing',
        priority: 'urgent',
        title: 'Acelerar Crescimento',
        description: 'Taxa de crescimento abaixo do ideal. Invista em marketing digital e programas de fidelização.',
        expected_impact: 'Crescimento de 15-20% em novos clientes nos próximos 3 meses',
        action_items: [
          'Lançar campanha em redes sociais',
          'Criar programa de cashback',
          'Desenvolver parcerias estratégicas locais'
        ],
        metrics: {
          current_growth: businessData.growth_rate,
          target_growth: 15,
          investment_recommended: businessData.total_sales * 0.05
        }
      });
    }

    const hasHighImpactTrends = marketIntelligence.some(
      mi => mi.impact_level === 'high' || mi.impact_level === 'critical'
    );

    if (hasHighImpactTrends) {
      recommendations.push({
        category: 'expansion',
        priority: 'medium',
        title: 'Aproveitar Tendências de Mercado',
        description: 'Mercado apresenta oportunidades significativas identificadas pela análise de tendências.',
        expected_impact: 'Posicionamento competitivo forte e captura de novos segmentos',
        action_items: [
          'Avaliar novos canais de venda (online, marketplace)',
          'Expandir mix de produtos baseado em tendências',
          'Investir em tecnologia e automação'
        ],
        metrics: {
          market_trends_identified: marketIntelligence.length,
          high_impact_trends: marketIntelligence.filter(mi => mi.impact_level === 'high').length
        }
      });
    }

    recommendations.push({
      category: 'risk_management',
      priority: 'high',
      title: 'Monitoramento Contínuo de Riscos',
      description: 'Mantenha vigilância sobre indicadores financeiros e de mercado para antecipar problemas.',
      expected_impact: 'Redução de 40% em perdas evitáveis e melhor preparação para crises',
      action_items: [
        'Revisar semanalmente indicadores de inadimplência',
        'Manter reserva de emergência de 3 meses',
        'Diversificar fornecedores e produtos'
      ],
      metrics: {
        current_monitoring: 'manual',
        recommended: 'automated',
        estimated_loss_reduction: businessData.total_sales * 0.02
      }
    });

    return recommendations;
  }

  private async detectAnomaliesAndOpportunities(
    businessData: BusinessData,
    marketIntelligence: any[]
  ): Promise<MarketAlert[]> {
    const alerts: MarketAlert[] = [];

    if (businessData.growth_rate > 20) {
      alerts.push({
        alert_type: 'milestone',
        severity: 'info',
        title: 'Meta de Crescimento Alcançada',
        message: `Parabéns! Seu negócio está crescendo ${businessData.growth_rate}% - acima da meta.`,
        data: { growth_rate: businessData.growth_rate },
        action_required: false
      });
    }

    if (businessData.churn_rate > 30) {
      alerts.push({
        alert_type: 'threat',
        severity: 'critical',
        title: 'Taxa de Churn Elevada',
        message: 'A perda de clientes está acima do aceitável. Ação imediata necessária.',
        data: { churn_rate: businessData.churn_rate, threshold: 30 },
        action_required: true
      });
    }

    const criticalTrends = marketIntelligence.filter(mi => mi.impact_level === 'critical');
    if (criticalTrends.length > 0) {
      alerts.push({
        alert_type: 'threat',
        severity: 'warning',
        title: 'Tendências Críticas Detectadas',
        message: `${criticalTrends.length} tendência(s) de mercado com impacto crítico identificada(s).`,
        data: { trends: criticalTrends.map(t => t.title) },
        action_required: true
      });
    }

    const opportunities = marketIntelligence.flatMap(mi =>
      mi.full_analysis?.opportunities || []
    );

    if (opportunities.length > 3) {
      alerts.push({
        alert_type: 'opportunity',
        severity: 'info',
        title: 'Múltiplas Oportunidades Identificadas',
        message: `${opportunities.length} oportunidades de mercado detectadas para exploração.`,
        data: { opportunities: opportunities.slice(0, 5) },
        action_required: false
      });
    }

    return alerts;
  }

  private async saveMarketIntelligence(insights: any[]) {
    for (const insight of insights) {
      await supabase.from('market_intelligence').insert({
        store_id: this.storeId,
        ...insight
      });
    }
  }

  private async saveRecommendations(recommendations: StrategicRecommendation[]) {
    for (const rec of recommendations) {
      await supabase.from('strategic_recommendations').insert({
        store_id: this.storeId,
        ...rec
      });
    }
  }

  private async saveAlerts(alerts: MarketAlert[]) {
    for (const alert of alerts) {
      await supabase.from('market_alerts').insert({
        store_id: this.storeId,
        ...alert
      });
    }
  }

  private async logActivity(
    activity_type: string,
    description: string,
    data_collected: any,
    status: 'success' | 'failed' | 'partial',
    processing_time_ms?: number,
    error_message?: string
  ) {
    await supabase.from('agent_activity_log').insert({
      store_id: this.storeId,
      activity_type,
      description,
      data_collected,
      status,
      processing_time_ms,
      error_message
    });
  }

  static async initializeForStore(storeId: string) {
    const { data: settings } = await supabase
      .from('intelligence_settings')
      .select('*')
      .eq('store_id', storeId)
      .maybeSingle();

    if (!settings) {
      await supabase.from('intelligence_settings').insert({
        store_id: storeId,
        industry_sector: 'varejo',
        target_market: 'local',
        monitoring_keywords: ['mercado', 'vendas', 'tendências'],
        analysis_frequency: 'daily',
        auto_recommendations: true
      });
    }
  }
}
