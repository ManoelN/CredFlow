interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export async function searchRealMarketData(query: string): Promise<TavilyResult[]> {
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
    console.error('Error searching real market data:', error);
    return [];
  }
}

export async function getEconomicIndicators() {
  const queries = [
    'taxa selic Brasil 2026 atual banco central',
    'inflação IPCA Brasil 2026',
    'PIB Brasil crescimento 2026 projeção',
    'índice confiança consumidor Brasil FGV',
  ];

  const results = await Promise.all(
    queries.map(query => searchRealMarketData(query))
  );

  return {
    selic: results[0],
    inflation: results[1],
    gdp: results[2],
    consumer_confidence: results[3],
  };
}

export async function getIndustryTrends(industry: string) {
  const queries = [
    `tendências ${industry} Brasil 2026`,
    `crescimento mercado ${industry} Brasil`,
    `inovações ${industry} tecnologia`,
    `comportamento consumidor ${industry}`,
  ];

  const results = await Promise.all(
    queries.map(query => searchRealMarketData(query))
  );

  return results.flat();
}

export async function getCompetitorIntelligence(industry: string, location: string) {
  const queries = [
    `principais empresas ${industry} ${location}`,
    `concorrência ${industry} Brasil análise`,
    `estratégias ${industry} líderes de mercado`,
  ];

  const results = await Promise.all(
    queries.map(query => searchRealMarketData(query))
  );

  return results.flat();
}

export async function analyzeMarketOpportunities(businessType: string) {
  const queries = [
    `oportunidades negócio ${businessType} 2026`,
    `nichos lucrativos ${businessType}`,
    `demanda não atendida ${businessType}`,
  ];

  const results = await Promise.all(
    queries.map(query => searchRealMarketData(query))
  );

  return results.flat();
}
