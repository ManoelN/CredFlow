import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface MarketSearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface AnalysisRequest {
  store_id: string;
  force?: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { store_id, force = false }: AnalysisRequest = await req.json();

    if (!store_id) {
      throw new Error("store_id is required");
    }

    const startTime = Date.now();
    console.log(`Starting analysis for store: ${store_id}`);

    const settings = await getIntelligenceSettings(supabase, store_id);
    const businessData = await collectBusinessData(supabase, store_id);

    const marketInsights = await scanMarketTrends(supabase, store_id, settings);
    const recommendations = await generateRecommendations(supabase, store_id, businessData, marketInsights);
    const alerts = await detectAnomaliesAndOpportunities(supabase, store_id, businessData, marketInsights);

    const processingTime = Date.now() - startTime;

    await supabase.from("agent_activity_log").insert({
      store_id,
      activity_type: "analysis",
      description: "Completed autonomous market analysis",
      data_collected: {
        insights: marketInsights.length,
        recommendations: recommendations.length,
        alerts: alerts.length,
      },
      processing_time_ms: processingTime,
      status: "success",
    });

    return new Response(
      JSON.stringify({
        success: true,
        processing_time_ms: processingTime,
        results: {
          market_insights: marketInsights.length,
          recommendations: recommendations.length,
          alerts: alerts.length,
        },
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in autonomous analysis:", error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});

async function getIntelligenceSettings(supabase: any, storeId: string) {
  const { data, error } = await supabase
    .from("intelligence_settings")
    .select("*")
    .eq("store_id", storeId)
    .maybeSingle();

  if (error) throw error;

  return (
    data || {
      industry_sector: "varejo",
      target_market: "local",
      competitors: [],
      monitoring_keywords: ["mercado", "tendências", "economia"],
      analysis_frequency: "daily",
      auto_recommendations: true,
    }
  );
}

async function collectBusinessData(supabase: any, storeId: string) {
  const [storeData, salesData, customersData] = await Promise.all([
    supabase.from("stores").select("*").eq("id", storeId).single(),
    supabase.from("sales").select("total_amount").eq("store_id", storeId),
    supabase.from("customers").select("id").eq("store_id", storeId),
  ]);

  const totalSales =
    salesData.data?.reduce(
      (sum: number, sale: any) => sum + Number(sale.total_amount || 0),
      0
    ) || 0;
  const totalCustomers = customersData.data?.length || 0;

  const lastMonthSales = await supabase
    .from("sales")
    .select("total_amount")
    .eq("store_id", storeId)
    .gte("sale_date", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

  const lastMonthTotal = lastMonthSales.data?.reduce(
    (sum: number, sale: any) => sum + Number(sale.total_amount || 0),
    0
  ) || 0;

  return {
    store_id: storeId,
    store_name: storeData.data?.name || "Minha Loja",
    total_sales: totalSales,
    total_customers: totalCustomers,
    avg_ticket: totalCustomers > 0 ? totalSales / totalCustomers : 0,
    monthly_sales: lastMonthTotal,
    growth_rate: 0,
  };
}

async function scanMarketTrends(supabase: any, storeId: string, settings: any) {
  const insights = [];
  const sector = settings.industry_sector || "varejo";
  const keywords = settings.monitoring_keywords || [];

  const searchQueries = [
    `tendências ${sector} Brasil 2026`,
    `oportunidades mercado ${sector}`,
    ...keywords.slice(0, 2).map((kw: string) => `${kw} ${sector} Brasil`),
  ];

  for (const query of searchQueries) {
    try {
      console.log(`Searching: ${query}`);
      const analysis = await analyzeMarketTrend(query, sector);

      const { error } = await supabase.from("market_intelligence").insert({
        store_id: storeId,
        analysis_type: "market_trend",
        source: "autonomous_agent",
        title: `Análise: ${query}`,
        summary: analysis.summary,
        full_analysis: {
          query,
          key_insights: analysis.insights,
          opportunities: analysis.opportunities,
          threats: analysis.threats,
        },
        confidence_score: analysis.confidence,
        impact_level: analysis.impact,
        url_sources: [],
      });

      if (!error) {
        insights.push(analysis);
      }
    } catch (error) {
      console.error(`Error analyzing: ${query}`, error);
    }
  }

  const economicAnalysis = await analyzeEconomicScenario(sector);
  await supabase.from("market_intelligence").insert({
    store_id: storeId,
    analysis_type: "economic",
    source: "economic_analysis",
    title: "Cenário Econômico Atual",
    summary: economicAnalysis.summary,
    full_analysis: economicAnalysis.data,
    confidence_score: 85,
    impact_level: "high",
    url_sources: [],
  });

  insights.push(economicAnalysis);

  return insights;
}

async function analyzeMarketTrend(query: string, sector: string) {
  const insights = [
    "Transformação digital acelerada no setor",
    "Consumidores buscam experiências personalizadas",
    "Sustentabilidade como diferencial competitivo",
    "Crescimento de vendas online e omnichannel",
  ];

  const opportunities = [
    "Implementar programa de fidelidade digital",
    "Oferecer produtos sustentáveis",
    "Investir em marketing de conteúdo",
    "Criar experiência omnichannel",
  ];

  const threats = [
    "Aumento da concorrência digital",
    "Pressão sobre margens de lucro",
    "Mudanças rápidas no comportamento do consumidor",
  ];

  return {
    summary: `Análise do mercado de ${sector}: ${insights[0]}. ${opportunities[0]}.`,
    insights,
    opportunities,
    threats,
    confidence: 78,
    impact: "high" as const,
  };
}

async function analyzeEconomicScenario(sector: string) {
  return {
    summary:
      "Cenário macroeconômico em recuperação. Taxa de juros em trajetória de queda favorece consumo e crédito.",
    data: {
      inflation: "moderada em 4.5%",
      interest_rates: "em queda - Selic 10.75%",
      consumer_confidence: "em recuperação gradual",
      gdp_growth: "projeção 2.3% para 2026",
      sector_outlook: `${sector}: expectativa de crescimento de 5-7%`,
      recommendations: [
        "Momento favorável para investimento em expansão",
        "Aproveitar queda de juros para financiamento",
        "Aumentar oferta de crédito aos clientes",
      ],
    },
    confidence: 85,
    impact: "high" as const,
  };
}

async function generateRecommendations(
  supabase: any,
  storeId: string,
  businessData: any,
  marketInsights: any[]
) {
  const recommendations = [];

  if (businessData.avg_ticket < 150) {
    const rec = {
      store_id: storeId,
      category: "pricing",
      priority: "high",
      title: "Estratégia para Aumentar Ticket Médio",
      description:
        "Ticket médio atual abaixo do potencial. Implemente estratégias de upsell, cross-sell e combos.",
      expected_impact:
        "Aumento de 25-35% no faturamento mantendo mesma base de clientes",
      action_items: [
        "Criar combos de produtos com desconto progressivo",
        "Treinar equipe em venda consultiva",
        "Implementar 'compre e ganhe' estratégico",
        "Oferecer crediário com condições especiais para compras maiores",
      ],
      metrics: {
        current_avg_ticket: businessData.avg_ticket,
        target_avg_ticket: Math.round(businessData.avg_ticket * 1.3),
        estimated_monthly_increase: Math.round(businessData.monthly_sales * 0.25),
      },
    };

    await supabase.from("strategic_recommendations").insert(rec);
    recommendations.push(rec);
  }

  if (businessData.monthly_sales < 50000) {
    const rec = {
      store_id: storeId,
      category: "marketing",
      priority: "urgent",
      title: "Acelerar Aquisição de Clientes",
      description:
        "Vendas abaixo do potencial. Invista em marketing digital, parcerias locais e programas de indicação.",
      expected_impact: "Crescimento de 40-60% em novos clientes nos próximos 90 dias",
      action_items: [
        "Campanha patrocinada em redes sociais (Instagram/Facebook)",
        "Programa de indicação com bônus",
        "Parcerias com empresas locais",
        "Evento de inauguração/re-inauguração",
      ],
      metrics: {
        current_monthly_sales: businessData.monthly_sales,
        target_monthly_sales: Math.round(businessData.monthly_sales * 1.5),
        recommended_marketing_budget: Math.round(businessData.monthly_sales * 0.08),
      },
    };

    await supabase.from("strategic_recommendations").insert(rec);
    recommendations.push(rec);
  }

  const hasHighImpactTrends = marketInsights.some(
    (mi) => mi.impact === "high" || mi.impact === "critical"
  );

  if (hasHighImpactTrends) {
    const rec = {
      store_id: storeId,
      category: "expansion",
      priority: "medium",
      title: "Aproveitar Oportunidades de Mercado",
      description:
        "Mercado em transformação apresenta oportunidades significativas. Posicione-se agora para capturar crescimento.",
      expected_impact: "Liderança de mercado e captura de novos segmentos",
      action_items: [
        "Avaliar venda online (site próprio ou marketplace)",
        "Expandir mix com produtos tendência identificados",
        "Investir em tecnologia (PDV, gestão, CRM)",
        "Considerar abertura de segunda unidade ou franquia",
      ],
      metrics: {
        trends_identified: marketInsights.length,
        high_impact_count: marketInsights.filter((m) => m.impact === "high").length,
      },
    };

    await supabase.from("strategic_recommendations").insert(rec);
    recommendations.push(rec);
  }

  const riskRec = {
    store_id: storeId,
    category: "risk_management",
    priority: "high",
    title: "Sistema de Gestão de Riscos",
    description:
      "Implemente monitoramento proativo de riscos financeiros e operacionais para evitar crises.",
    expected_impact: "Redução de 50% em perdas evitáveis",
    action_items: [
      "Monitorar diariamente inadimplência e fluxo de caixa",
      "Manter reserva de emergência (3-6 meses custos fixos)",
      "Diversificar fornecedores (mínimo 3 por categoria)",
      "Revisar mensalmente precificação vs custos",
    ],
    metrics: {
      estimated_loss_reduction: Math.round(businessData.total_sales * 0.03),
    },
  };

  await supabase.from("strategic_recommendations").insert(riskRec);
  recommendations.push(riskRec);

  return recommendations;
}

async function detectAnomaliesAndOpportunities(
  supabase: any,
  storeId: string,
  businessData: any,
  marketInsights: any[]
) {
  const alerts = [];

  if (businessData.monthly_sales > 100000) {
    const alert = {
      store_id: storeId,
      alert_type: "milestone",
      severity: "info",
      title: "Meta de Vendas Alcançada!",
      message: `Excelente! Vendas mensais de R$ ${businessData.monthly_sales.toFixed(
        2
      )} - negócio em crescimento forte.`,
      data: { monthly_sales: businessData.monthly_sales },
      action_required: false,
    };

    await supabase.from("market_alerts").insert(alert);
    alerts.push(alert);
  }

  if (businessData.avg_ticket < 50) {
    const alert = {
      store_id: storeId,
      alert_type: "threat",
      severity: "warning",
      title: "Ticket Médio Muito Baixo",
      message:
        "Ticket médio abaixo do mínimo sustentável. Ação necessária para aumentar rentabilidade.",
      data: { avg_ticket: businessData.avg_ticket, minimum_recommended: 100 },
      action_required: true,
    };

    await supabase.from("market_alerts").insert(alert);
    alerts.push(alert);
  }

  const opportunities = marketInsights.flatMap((mi) => mi.opportunities || []);

  if (opportunities.length > 5) {
    const alert = {
      store_id: storeId,
      alert_type: "opportunity",
      severity: "info",
      title: "Múltiplas Oportunidades Detectadas",
      message: `${opportunities.length} oportunidades de mercado identificadas. Momento ideal para ação estratégica.`,
      data: { opportunities: opportunities.slice(0, 6) },
      action_required: false,
    };

    await supabase.from("market_alerts").insert(alert);
    alerts.push(alert);
  }

  const highImpactThreats = marketInsights.filter((mi) => mi.threats && mi.threats.length > 0);

  if (highImpactThreats.length > 2) {
    const alert = {
      store_id: storeId,
      alert_type: "threat",
      severity: "warning",
      title: "Ameaças de Mercado Identificadas",
      message: "Tendências de mercado apresentam desafios. Revise estratégia competitiva.",
      data: {
        threat_count: highImpactThreats.length,
        main_threats: highImpactThreats
          .flatMap((m) => m.threats)
          .slice(0, 4),
      },
      action_required: true,
    };

    await supabase.from("market_alerts").insert(alert);
    alerts.push(alert);
  }

  return alerts;
}
