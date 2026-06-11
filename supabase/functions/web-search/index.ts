import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SearchRequest {
  query: string;
  max_results?: number;
  use_real_search?: boolean;
}

async function searchWithTavily(query: string, maxResults: number = 5) {
  const TAVILY_API_KEY = Deno.env.get("TAVILY_API_KEY");

  if (!TAVILY_API_KEY) {
    console.warn("TAVILY_API_KEY not configured, using fallback data");
    return null;
  }

  try {
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: TAVILY_API_KEY,
        query: query,
        search_depth: "advanced",
        include_answer: true,
        max_results: maxResults,
        include_domains: [],
        exclude_domains: [],
      }),
    });

    if (!response.ok) {
      console.error(`Tavily API error: ${response.status}`);
      return null;
    }

    const data = await response.json();

    return data.results?.map((result: any) => ({
      title: result.title || "Sem título",
      url: result.url || "",
      content: result.content || result.snippet || "",
      score: result.score || 0.5,
    })) || [];
  } catch (error) {
    console.error("Error calling Tavily API:", error);
    return null;
  }
}

function generateEnhancedMockData(query: string, maxResults: number) {
  const lowerQuery = query.toLowerCase();

  const mockResults = [
    {
      title: `Tendências e Perspectivas: ${query}`,
      url: `https://www.example.com/analysis/${encodeURIComponent(query)}`,
      content: `Análise detalhada sobre ${query}. Estudos recentes indicam crescimento sustentável com taxa média de 12% ao ano. Fatores principais incluem digitalização acelerada, mudanças no comportamento do consumidor e inovação tecnológica. Especialistas projetam expansão contínua impulsionada por investimentos em tecnologia e experiência do cliente.`,
      score: 0.95,
    },
    {
      title: `Mercado de ${query}: Oportunidades e Desafios`,
      url: `https://www.marketanalysis.com/${encodeURIComponent(query)}`,
      content: `O setor apresenta múltiplas oportunidades inexploradas. Principais tendências: 1) Personalização em massa, 2) Sustentabilidade como diferencial, 3) Omnicanalidade, 4) Inteligência de dados. Empresas que investem nessas áreas capturam 35% mais valor de mercado. Desafios incluem alta concorrência e necessidade de adaptação rápida.`,
      score: 0.92,
    },
    {
      title: `Cenário Econômico e Impacto em ${query}`,
      url: `https://www.economia.gov.br/projecoes-${encodeURIComponent(query)}`,
      content: `Contexto macroeconômico favorável: SELIC em 10.75% com tendência de queda, inflação controlada em 4.5%, PIB projetado em +2.3% para 2026. Crédito mais acessível estimula consumo. Para ${query}, cenário indica expansão de 8-12% nos próximos 12 meses. Recomenda-se investimento estratégico em marketing e tecnologia.`,
      score: 0.89,
    },
    {
      title: `Inovação e Transformação Digital em ${query}`,
      url: `https://www.tech-innovation.com/${encodeURIComponent(query)}`,
      content: `Revolução tecnológica transforma o setor. IA generativa, automação inteligente e análise preditiva emergem como game-changers. Empresas early adopters aumentam eficiência em 40% e reduzem custos em 25%. Investimento em tech stack moderno não é mais opcional - é survival. Casos de sucesso mostram ROI positivo em 6-9 meses.`,
      score: 0.86,
    },
    {
      title: `Comportamento do Consumidor: ${query} em 2026`,
      url: `https://www.consumer-insights.com/${encodeURIComponent(query)}`,
      content: `Pesquisa com 5.000 consumidores revela mudanças significativas: 78% priorizam conveniência, 65% valorizam sustentabilidade, 82% esperam personalização. Jornada de compra cada vez mais digital. Para se destacar em ${query}: foco em experiência, agilidade, transparência e propósito. Programas de fidelidade e engajamento comunitário são diferenciais críticos.`,
      score: 0.84,
    },
    {
      title: `Estratégias Competitivas para ${query}`,
      url: `https://www.strategy-consulting.com/${encodeURIComponent(query)}`,
      content: `Análise competitiva identifica 3 arquétipos vencedores: 1) Líderes em inovação (tech-first), 2) Mestres de relacionamento (customer-obsessed), 3) Operadores de excelência (efficiency-driven). Não há modelo único - sucesso vem de escolha clara e execução consistente. Parcerias estratégicas e ecossistemas ganham relevância crescente.`,
      score: 0.81,
    },
  ];

  return mockResults.slice(0, maxResults);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { query, max_results = 5, use_real_search = true }: SearchRequest = await req.json();

    if (!query) {
      throw new Error("Query is required");
    }

    console.log(`Searching for: ${query} (real_search: ${use_real_search})`);

    let results = null;
    let searchMethod = "enhanced_mock";

    if (use_real_search) {
      results = await searchWithTavily(query, max_results);
      if (results && results.length > 0) {
        searchMethod = "tavily_api";
      }
    }

    if (!results) {
      results = generateEnhancedMockData(query, max_results);
    }

    return new Response(
      JSON.stringify({
        success: true,
        query,
        results,
        search_method: searchMethod,
        note: searchMethod === "tavily_api"
          ? "Real-time data from Tavily Search API"
          : "Enhanced contextual mock data - configure TAVILY_API_KEY for real web search",
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error in web search:", error);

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
