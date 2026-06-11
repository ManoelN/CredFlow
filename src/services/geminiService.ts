const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent';

interface GeminiResponse {
  candidates: {
    content: {
      parts: { text: string }[];
    };
  }[];
}

export async function callGemini(prompt: string, context?: string): Promise<string> {
  try {
    if (!GEMINI_API_KEY) {
      throw new Error('Chave da API Gemini não configurada');
    }

    const fullPrompt = context
      ? `${context}\n\nUsuário: ${prompt}`
      : prompt;

    console.log('Calling Gemini API...');

    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: fullPrompt }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Gemini API error response:', errorData);
      throw new Error(`Erro na API Gemini (${response.status}): ${errorData.substring(0, 200)}`);
    }

    const data: GeminiResponse = await response.json();

    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      console.error('Unexpected response format:', data);
      throw new Error('Formato de resposta inesperado da API');
    }

    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error('Error calling Gemini:', error);
    if (error instanceof Error) {
      throw new Error(`Erro ao chamar Gemini: ${error.message}`);
    }
    throw error;
  }
}

export async function analyzeCustomerData(
  totalCustomers: number,
  activeCustomers: number,
  totalRevenue: number,
  overdueSales: number,
  avgTicket: number,
  segments: Record<string, number>
): Promise<string> {
  const context = `Você é um consultor financeiro especializado em análise de crédito e gestão de carteira de clientes.
Analise os dados abaixo e forneça insights práticos e acionáveis em português brasileiro.

DADOS DO NEGÓCIO:
- Total de clientes: ${totalCustomers}
- Clientes ativos (últimos 30 dias): ${activeCustomers}
- Receita total: R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
- Vendas em atraso: ${overdueSales}
- Ticket médio: R$ ${avgTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

SEGMENTAÇÃO DE CLIENTES (Matriz BCG):
- Estrelas (Alto Valor + Baixo Risco): ${segments.stars || 0} clientes
- Vacas Leiteiras (Médio Valor + Baixo Risco): ${segments.cows || 0} clientes
- Pontos de Interrogação (Alto Valor + Alto Risco): ${segments.questions || 0} clientes
- Abacaxis (Baixo Valor + Alto Risco): ${segments.problems || 0} clientes

Forneça uma análise com:
1. Resumo executivo da saúde do negócio (2-3 frases)
2. Principais riscos identificados
3. Oportunidades de crescimento
4. 3 ações prioritárias e específicas para os próximos 7 dias

Seja direto, prático e use linguagem simples.`;

  return await callGemini('Analise estes dados e forneça insights acionáveis.', context);
}

export async function answerBusinessQuestion(
  question: string,
  businessData: {
    totalCustomers: number;
    totalRevenue: number;
    overdueSales: number;
    segments: Record<string, number>;
  }
): Promise<string> {
  const context = `Você é um consultor financeiro especializado em crédito e cobrança.
Responda à pergunta do usuário com base nos dados do negócio abaixo.

DADOS DISPONÍVEIS:
- Total de clientes: ${businessData.totalCustomers}
- Receita total: R$ ${businessData.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
- Vendas em atraso: ${businessData.overdueSales}
- Estrelas: ${businessData.segments.stars || 0} clientes
- Vacas Leiteiras: ${businessData.segments.cows || 0} clientes
- Pontos de Interrogação: ${businessData.segments.questions || 0} clientes
- Abacaxis: ${businessData.segments.problems || 0} clientes

Responda de forma clara, direta e prática em português brasileiro.`;

  return await callGemini(question, context);
}

export async function generateCustomerStrategy(
  customerName: string,
  segment: string,
  totalPurchases: number,
  overduePurchases: number,
  avgDaysLate: number
): Promise<string> {
  const context = `Você é um especialista em relacionamento com clientes e recuperação de crédito.
Crie uma estratégia personalizada para o cliente abaixo.

DADOS DO CLIENTE:
- Nome: ${customerName}
- Segmento: ${segment}
- Total de compras: ${totalPurchases}
- Compras em atraso: ${overduePurchases}
- Média de dias em atraso: ${avgDaysLate} dias

Forneça:
1. Análise do perfil do cliente (2-3 frases)
2. Estratégia de abordagem recomendada
3. Sugestões de ofertas ou condições especiais
4. Script sugerido para contato (WhatsApp/telefone)

Seja prático e direto ao ponto.`;

  return await callGemini('Crie uma estratégia para este cliente.', context);
}
