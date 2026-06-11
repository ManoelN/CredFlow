interface SearchResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface MarketTrend {
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  sources: string[];
}

export async function searchMarketTrends(query: string): Promise<SearchResult[]> {
  try {
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/web-search`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      }
    );

    if (!response.ok) {
      throw new Error('Search failed');
    }

    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.error('Error searching market trends:', error);
    return [];
  }
}

export async function analyzeCompetitorLandscape(
  industry: string,
  location: string
): Promise<MarketTrend[]> {
  const queries = [
    `principais concorrentes ${industry} ${location}`,
    `tendências ${industry} Brasil 2026`,
    `oportunidades mercado ${industry}`,
  ];

  const trends: MarketTrend[] = [];

  for (const query of queries) {
    const results = await searchMarketTrends(query);

    if (results.length > 0) {
      trends.push({
        title: `Análise: ${query}`,
        description: results
          .slice(0, 3)
          .map((r) => r.content.substring(0, 200))
          .join(' '),
        impact: 'medium',
        confidence: 75,
        sources: results.map((r) => r.url),
      });
    }
  }

  return trends;
}

export async function analyzEconomicIndicators(): Promise<MarketTrend[]> {
  const queries = [
    'taxa selic Brasil atual',
    'inflação Brasil 2026',
    'PIB Brasil projeção',
    'confiança consumidor Brasil',
  ];

  const trends: MarketTrend[] = [];

  for (const query of queries) {
    const results = await searchMarketTrends(query);

    if (results.length > 0) {
      trends.push({
        title: query.charAt(0).toUpperCase() + query.slice(1),
        description: results[0]?.content.substring(0, 300) || '',
        impact: 'high',
        confidence: 85,
        sources: results.slice(0, 2).map((r) => r.url),
      });
    }
  }

  return trends;
}

export async function detectMarketOpportunities(
  businessData: {
    industry: string;
    location: string;
    current_revenue: number;
    customer_base: number;
  }
): Promise<MarketTrend[]> {
  const opportunities: MarketTrend[] = [];

  const growthPotential = businessData.current_revenue < 100000;
  const smallCustomerBase = businessData.customer_base < 500;

  if (growthPotential) {
    opportunities.push({
      title: 'Oportunidade de Crescimento Acelerado',
      description:
        'Seu negócio está em fase de crescimento inicial. Este é o momento ideal para investir em marketing digital e programas de fidelização para acelerar a aquisição de clientes.',
      impact: 'high',
      confidence: 90,
      sources: [],
    });
  }

  if (smallCustomerBase) {
    opportunities.push({
      title: 'Expandir Base de Clientes',
      description:
        'Base de clientes ainda pequena representa grande oportunidade. Foque em parcerias locais, programas de indicação e presença digital para capturar mercado.',
      impact: 'high',
      confidence: 85,
      sources: [],
    });
  }

  const digitalResults = await searchMarketTrends(
    `digitalização ${businessData.industry} Brasil`
  );
  if (digitalResults.length > 0) {
    opportunities.push({
      title: 'Transformação Digital',
      description:
        'Setor em processo de digitalização. Empresas que investem cedo em tecnologia ganham vantagem competitiva significativa.',
      impact: 'critical',
      confidence: 80,
      sources: digitalResults.slice(0, 2).map((r) => r.url),
    });
  }

  return opportunities;
}

export async function generateStrategicInsights(
  storeData: any
): Promise<{
  insights: MarketTrend[];
  recommendations: string[];
  threats: string[];
}> {
  const industry = storeData.industry || 'varejo';
  const location = storeData.location || 'Brasil';

  const [competitorTrends, economicTrends, opportunities] = await Promise.all([
    analyzeCompetitorLandscape(industry, location),
    analyzEconomicIndicators(),
    detectMarketOpportunities({
      industry,
      location,
      current_revenue: storeData.total_sales || 0,
      customer_base: storeData.customer_count || 0,
    }),
  ]);

  const insights = [...competitorTrends, ...economicTrends, ...opportunities];

  const recommendations = [
    'Investir em marketing digital com foco em ROI',
    'Implementar programa de fidelidade baseado em pontos',
    'Criar presença em marketplaces online',
    'Desenvolver parcerias estratégicas com empresas complementares',
    'Otimizar processos internos com tecnologia',
  ];

  const threats = [
    'Aumento da concorrência digital',
    'Mudanças nas preferências dos consumidores',
    'Volatilidade econômica',
    'Pressão sobre margens de lucro',
  ];

  return {
    insights,
    recommendations,
    threats,
  };
}
