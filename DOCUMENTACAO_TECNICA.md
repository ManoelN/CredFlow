# CrediFlow - Documentação Técnica Completa

## 📖 Guia do Desenvolvedor

---

## 1. INTERFACES E TIPOS TYPESCRIPT

### 1.1 Entidades Principais

```typescript
// Store (Loja)
interface Store {
  id: string;
  owner_id: string;
  name: string;
  cnpj?: string;
  phone: string;
  address?: string;
  created_at: string;
  updated_at: string;
}

// Customer (Cliente)
interface Customer {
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

// Sale (Venda)
interface Sale {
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

// Installment (Parcela)
interface Installment {
  id: string;
  store_id: string;
  sale_id: string;
  customer_id: string;
  installment_number: number;
  amount: number;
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

// Payment (Pagamento)
interface Payment {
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

// Expense (Despesa)
interface Expense {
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
```

### 1.2 Tipos do Módulo de Inteligência

```typescript
// Score de Cliente
interface CustomerScore {
  customerId: string;
  score: number;                    // 0-100
  riskLevel: 'low' | 'medium' | 'high';
  totalPurchases: number;           // Valor total comprado
  totalPaid: number;                // Valor total pago
  latePayments: number;             // Quantidade de atrasos
  avgDaysLate: number;              // Média de dias de atraso
  lastPurchaseDate: string | null;  // Última compra
}

// Previsão de Fluxo de Caixa
interface CashFlowPrediction {
  next7Days: number;
  next15Days: number;
  next30Days: number;
  predictedVsRealized: {
    predicted: number;
    realized: number;
    accuracy: number;
  };
}

// Insight Automático
interface Insight {
  id: string;
  type: 'warning' | 'success' | 'info' | 'danger';
  title: string;
  message: string;
  priority: number;         // 1-10 (maior = mais importante)
  actionable: boolean;
  action?: string;
}

// Recomendação
interface Recommendation {
  id: string;
  category: 'risk' | 'collection' | 'payment_terms' | 'operational';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  customerId?: string;
}
```

---

## 2. SERVIÇO DE INTELIGÊNCIA - API

### 2.1 calculateCustomerScore()

Calcula o score de crédito de um cliente.

**Assinatura**:
```typescript
static calculateCustomerScore(
  customer: Customer,
  sales: Sale[],
  installments: Installment[],
  payments: Payment[]
): CustomerScore
```

**Exemplo de Uso**:
```typescript
import { IntelligenceService } from '../services/intelligence';

const score = IntelligenceService.calculateCustomerScore(
  customer,
  allSales,
  allInstallments,
  allPayments
);

console.log(score);
// {
//   customerId: "uuid",
//   score: 75,
//   riskLevel: "low",
//   totalPurchases: 5000,
//   totalPaid: 4500,
//   latePayments: 2,
//   avgDaysLate: 5,
//   lastPurchaseDate: "2026-01-01"
// }
```

**Lógica do Algoritmo**:
```typescript
// 1. Inicializa com 100 pontos
let score = 100;

// 2. Penaliza por atrasos
const latePaymentRate = latePayments / totalInstallments;
score -= latePaymentRate * 40;

// 3. Penaliza por tempo de atraso
if (avgDaysLate > 30) score -= 20;
else if (avgDaysLate > 15) score -= 10;
else if (avgDaysLate > 7) score -= 5;

// 4. Bonifica por taxa de pagamento
const paymentRate = totalPaid / totalPurchases;
score += paymentRate * 10;

// 5. Bonifica por fidelidade
if (totalSales > 10) score += 5;
else if (totalSales > 5) score += 3;

// 6. Bonifica por compra recente
if (daysSinceLastPurchase < 30) score += 5;

// 7. Normaliza (0-100)
score = Math.max(0, Math.min(100, score));
```

---

### 2.2 predictCashFlow()

Prevê recebimentos futuros com base em parcelas pendentes.

**Assinatura**:
```typescript
static predictCashFlow(
  installments: Installment[]
): CashFlowPrediction
```

**Exemplo de Uso**:
```typescript
const prediction = IntelligenceService.predictCashFlow(allInstallments);

console.log(prediction);
// {
//   next7Days: 2500.00,
//   next15Days: 5000.00,
//   next30Days: 12000.00,
//   predictedVsRealized: {
//     predicted: 10000,
//     realized: 8500,
//     accuracy: 85
//   }
// }
```

**Lógica do Algoritmo**:
```typescript
// 1. Filtra parcelas pendentes
const pending = installments.filter(i => i.status === 'pending');

// 2. Soma valores até cada prazo
const next7Days = pending
  .filter(i => new Date(i.due_date) <= in7Days)
  .reduce((sum, i) => sum + i.amount, 0);

// 3. Calcula acurácia histórica (últimos 30 dias)
const last30 = installments.filter(i => inLast30Days(i.due_date));
const predicted = last30.filter(i => i.status === 'pending').sum();
const realized = last30.filter(i => i.status === 'paid').sum();
const accuracy = (realized / predicted) * 100;

// 4. Aplica acurácia nas previsões
return {
  next7Days: next7Days * (accuracy / 100),
  next15Days: next15Days * (accuracy / 100),
  next30Days: next30Days * (accuracy / 100),
  predictedVsRealized: { predicted, realized, accuracy }
};
```

---

### 2.3 generateInsights()

Gera insights automáticos baseados em análise de dados.

**Assinatura**:
```typescript
static generateInsights(
  customers: Customer[],
  sales: Sale[],
  installments: Installment[],
  payments: Payment[],
  customerScores: CustomerScore[]
): Insight[]
```

**Exemplo de Uso**:
```typescript
const insights = IntelligenceService.generateInsights(
  customers,
  sales,
  installments,
  payments,
  scores
);

insights.forEach(insight => {
  console.log(`[${insight.type}] ${insight.title}`);
  console.log(insight.message);
});
```

**Insights Gerados**:

1. **Inadimplência Alta**
```typescript
{
  id: 'high-default-rate',
  type: 'danger',
  title: 'Taxa de Inadimplência Alta',
  message: 'Sua taxa de inadimplência está em 25%. Considere revisar...',
  priority: 10,
  actionable: true,
  action: 'Revisar clientes de alto risco'
}
```

2. **Clientes de Alto Risco**
```typescript
{
  id: 'high-risk-customers',
  type: 'warning',
  title: 'Clientes de Alto Risco',
  message: '5 clientes de alto risco representam 60% dos débitos totais',
  priority: 8,
  actionable: true,
  action: 'Ver clientes de risco'
}
```

3. **Melhor Dia de Recebimento**
```typescript
{
  id: 'best-payment-day',
  type: 'info',
  title: 'Melhor Dia de Recebimento',
  message: 'Seu melhor dia de recebimento é sexta-feira',
  priority: 2,
  actionable: false
}
```

---

### 2.4 generateRecommendations()

Cria recomendações personalizadas para o lojista.

**Assinatura**:
```typescript
static generateRecommendations(
  customers: Customer[],
  installments: Installment[],
  customerScores: CustomerScore[]
): Recommendation[]
```

**Exemplo de Uso**:
```typescript
const recommendations = IntelligenceService.generateRecommendations(
  customers,
  installments,
  scores
);

recommendations.forEach(rec => {
  console.log(`[${rec.impact}] ${rec.title}`);
  console.log(rec.description);
});
```

**Recomendações Geradas**:

1. **Limite de Crédito**
```typescript
{
  id: 'risk-uuid',
  category: 'risk',
  title: 'Limite de crédito para João Silva',
  description: 'Cliente com score 35 e 5 atrasos. Considere limitar...',
  impact: 'high',
  customerId: 'uuid'
}
```

2. **Ação de Cobrança**
```typescript
{
  id: 'collection-uuid',
  category: 'collection',
  title: 'Ação de cobrança: Maria Santos',
  description: 'Cliente com 3 parcelas em atraso. Recomenda-se contato...',
  impact: 'high',
  customerId: 'uuid'
}
```

3. **Cobrança Preventiva**
```typescript
{
  id: 'preventive-collection',
  category: 'collection',
  title: 'Cobrança Preventiva',
  description: '10 parcelas vencem nos próximos 2 dias. Envie lembretes...',
  impact: 'medium'
}
```

---

## 3. QUERIES SUPABASE

### 3.1 Padrões de Query

**Query Simples**:
```typescript
const { data, error } = await supabase
  .from('customers')
  .select('*')
  .eq('store_id', storeId)
  .order('created_at', { ascending: false });
```

**Query com Join**:
```typescript
const { data, error } = await supabase
  .from('sales')
  .select(`
    *,
    customer:customers(*)
  `)
  .eq('store_id', storeId);
```

**Query com Filtros Múltiplos**:
```typescript
const { data, error } = await supabase
  .from('installments')
  .select('*')
  .eq('store_id', storeId)
  .eq('status', 'pending')
  .gte('due_date', startDate)
  .lte('due_date', endDate);
```

---

### 3.2 Operações CRUD

**Create**:
```typescript
const { data, error } = await supabase
  .from('customers')
  .insert({
    store_id: storeId,
    name: 'João Silva',
    phone: '11999999999',
    status: 'active'
  })
  .select()
  .single();
```

**Read**:
```typescript
const { data, error } = await supabase
  .from('customers')
  .select('*')
  .eq('id', customerId)
  .maybeSingle();
```

**Update**:
```typescript
const { error } = await supabase
  .from('customers')
  .update({ status: 'blocked' })
  .eq('id', customerId);
```

**Delete**:
```typescript
const { error } = await supabase
  .from('customers')
  .delete()
  .eq('id', customerId);
```

---

### 3.3 Transações Complexas

**Criar Venda com Parcelas**:
```typescript
// 1. Criar venda
const { data: sale, error: saleError } = await supabase
  .from('sales')
  .insert({
    store_id: storeId,
    customer_id: customerId,
    total_amount: 1000,
    installments_count: 10,
    status: 'active'
  })
  .select()
  .single();

if (saleError) throw saleError;

// 2. Criar parcelas
const installments = Array.from({ length: 10 }, (_, i) => ({
  store_id: storeId,
  sale_id: sale.id,
  customer_id: customerId,
  installment_number: i + 1,
  amount: 100,
  due_date: addMonths(new Date(), i),
  status: 'pending'
}));

const { error: installmentsError } = await supabase
  .from('installments')
  .insert(installments);

if (installmentsError) throw installmentsError;
```

**Marcar Parcela como Paga**:
```typescript
// 1. Atualizar parcela
const { error: updateError } = await supabase
  .from('installments')
  .update({
    status: 'paid',
    paid_date: new Date().toISOString(),
    payment_method: 'cash'
  })
  .eq('id', installmentId);

if (updateError) throw updateError;

// 2. Registrar pagamento
const { error: paymentError } = await supabase
  .from('payments')
  .insert({
    store_id: storeId,
    installment_id: installmentId,
    amount: installmentAmount,
    payment_method: 'cash',
    payment_date: new Date().toISOString()
  });

if (paymentError) throw paymentError;
```

---

## 4. COMPONENTES REACT

### 4.1 Componentes Base

**Button**:
```typescript
<Button
  variant="primary"    // primary | secondary | danger | success
  size="md"           // sm | md | lg
  fullWidth={false}
  onClick={handleClick}
>
  Salvar
</Button>
```

**Input**:
```typescript
<Input
  label="Nome"
  type="text"
  placeholder="Digite o nome"
  value={name}
  onChange={(e) => setName(e.target.value)}
  required
  error={errorMessage}
  helperText="Campo obrigatório"
/>
```

**Card**:
```typescript
<Card className="custom-class">
  <CardHeader>
    <h3>Título</h3>
  </CardHeader>
  <CardContent>
    <p>Conteúdo</p>
  </CardContent>
</Card>
```

---

### 4.2 Componentes de Inteligência

**ScoreBadge**:
```typescript
<ScoreBadge
  score={75}          // 0-100
  size="md"           // sm | md | lg
  showLabel={true}    // Mostra "Baixo Risco"
/>
```

**InsightCard**:
```typescript
<InsightCard
  insight={{
    id: 'insight-1',
    type: 'warning',
    title: 'Atenção',
    message: 'Sua inadimplência aumentou',
    priority: 8,
    actionable: true,
    action: 'Ver detalhes'
  }}
  onAction={() => handleAction()}
/>
```

---

## 5. HOOKS CUSTOMIZADOS

### 5.1 useAuth()

Contexto de autenticação.

```typescript
const {
  user,          // User | null
  session,       // Session | null
  store,         // Store | null
  loading,       // boolean
  signUp,        // (email, password, storeName, phone) => Promise<void>
  signIn,        // (email, password) => Promise<void>
  signOut,       // () => Promise<void>
  refreshStore   // () => Promise<void>
} = useAuth();
```

**Exemplo de Uso**:
```typescript
function MyComponent() {
  const { user, store, signOut } = useAuth();

  if (!user) {
    return <Login />;
  }

  return (
    <div>
      <p>Loja: {store?.name}</p>
      <button onClick={signOut}>Sair</button>
    </div>
  );
}
```

---

## 6. NAVEGAÇÃO

### 6.1 Sistema de Navegação

A navegação é feita via eventos customizados:

```typescript
// Navegar para outra página
window.dispatchEvent(
  new CustomEvent('navigate', { detail: 'customers' })
);

// Páginas disponíveis:
// - dashboard
// - customers
// - sales
// - financial
// - insights
// - reports
```

**Exemplo no Componente**:
```typescript
<Button onClick={() => {
  window.dispatchEvent(
    new CustomEvent('navigate', { detail: 'insights' })
  );
}}>
  Ver Insights
</Button>
```

---

## 7. UTILITÁRIOS

### 7.1 Formatação de Moeda

```typescript
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

// Uso:
formatCurrency(1500.50); // "R$ 1.500,50"
```

### 7.2 Formatação de Data

```typescript
const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('pt-BR');
};

// Uso:
formatDate('2026-01-05'); // "05/01/2026"
```

### 7.3 Cálculo de Dias de Atraso

```typescript
const calculateDaysLate = (dueDate: string): number => {
  const due = new Date(dueDate);
  const today = new Date();
  const diff = today.getTime() - due.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};
```

---

## 8. BOAS PRÁTICAS

### 8.1 Tratamento de Erros

**Padrão Recomendado**:
```typescript
try {
  const { data, error } = await supabase
    .from('customers')
    .insert(customerData);

  if (error) throw error;

  // Sucesso
  alert('Cliente criado com sucesso!');
  await loadCustomers();

} catch (error) {
  console.error('Error creating customer:', error);
  alert('Erro ao criar cliente');
}
```

### 8.2 Loading States

**Padrão Recomendado**:
```typescript
const [loading, setLoading] = useState(true);

useEffect(() => {
  loadData();
}, []);

const loadData = async () => {
  setLoading(true);
  try {
    // carregar dados
  } finally {
    setLoading(false);
  }
};

if (loading) {
  return <LoadingSpinner />;
}

return <DataDisplay />;
```

### 8.3 Formulários

**Padrão Recomendado**:
```typescript
const [formData, setFormData] = useState({
  name: '',
  email: '',
  phone: ''
});

const handleSubmit = async (e: FormEvent) => {
  e.preventDefault();

  // Validação
  if (!formData.name) {
    alert('Nome é obrigatório');
    return;
  }

  // Salvar
  try {
    await saveData(formData);
    setFormData({ name: '', email: '', phone: '' }); // Reset
  } catch (error) {
    console.error(error);
  }
};
```

---

## 9. PERFORMANCE

### 9.1 Otimizações Implementadas

**Queries Paralelas**:
```typescript
// ❌ Ruim: Sequential
const customers = await loadCustomers();
const sales = await loadSales();
const installments = await loadInstallments();

// ✅ Bom: Paralelo
const [customers, sales, installments] = await Promise.all([
  loadCustomers(),
  loadSales(),
  loadInstallments()
]);
```

**Filtragem no Banco**:
```typescript
// ❌ Ruim: Filtrar no cliente
const allData = await supabase.from('installments').select('*');
const pending = allData.filter(i => i.status === 'pending');

// ✅ Bom: Filtrar no banco
const { data } = await supabase
  .from('installments')
  .select('*')
  .eq('status', 'pending');
```

**Índices Utilizados**:
```sql
-- Todas as queries usam índices existentes
SELECT * FROM customers WHERE store_id = ?;  -- usa idx_customers_store_id
SELECT * FROM installments WHERE due_date >= ?; -- usa idx_installments_due_date
```

---

## 10. SEGURANÇA

### 10.1 RLS - Exemplos Práticos

**Verificar Propriedade**:
```sql
-- Cliente só vê dados da própria loja
CREATE POLICY "Store owners view customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );
```

**Evitar Vazamento de Dados**:
```sql
-- Impossível fazer join entre lojas diferentes
-- A RLS bloqueia automaticamente
SELECT * FROM customers c
JOIN sales s ON c.id = s.customer_id
-- Resultado: só retorna dados da loja do usuário logado
```

### 10.2 Validações Frontend

```typescript
// Sempre validar antes de enviar ao banco
const validateCustomer = (data: any): string[] => {
  const errors: string[] = [];

  if (!data.name) errors.push('Nome é obrigatório');
  if (!data.phone) errors.push('Telefone é obrigatório');
  if (data.email && !isValidEmail(data.email)) {
    errors.push('Email inválido');
  }

  return errors;
};
```

---

## 11. TESTES

### 11.1 Testes Manuais Recomendados

**Fluxo Completo de Venda**:
```
1. Login no sistema
2. Criar novo cliente
3. Criar venda parcelada (3x)
4. Verificar parcelas criadas
5. Marcar primeira parcela como paga
6. Verificar atualização do dashboard
7. Verificar cálculo de score
8. Verificar insights gerados
```

**Fluxo de Inadimplência**:
```
1. Criar venda com parcela vencida
2. Verificar status "overdue"
3. Verificar alerta no dashboard
4. Verificar insight de inadimplência
5. Verificar recomendação de cobrança
6. Marcar como paga
7. Verificar atualização de score
```

---

## 12. DEPLOY

### 12.1 Checklist Pré-Deploy

- [ ] Build sem erros: `npm run build`
- [ ] TypeScript sem erros: `npm run typecheck`
- [ ] Variáveis de ambiente configuradas
- [ ] Migrações aplicadas no Supabase
- [ ] RLS testado e funcionando
- [ ] Teste manual de todos os fluxos
- [ ] Performance verificada (bundle size < 1MB)

### 12.2 Variáveis de Ambiente

**Produção**:
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_publica
```

**Desenvolvimento**:
```env
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=chave_local
```

---

## 13. TROUBLESHOOTING

### 13.1 Problemas Comuns

**Erro: "Row level security policy violation"**
```
Causa: Tentando acessar dados sem permissão
Solução: Verificar se store_id está correto nas queries
```

**Erro: "Cannot read property of undefined"**
```
Causa: Dados não carregados ainda
Solução: Adicionar verificação: if (!data) return null;
```

**Score não atualiza**
```
Causa: Dados não recarregados após mudança
Solução: Chamar loadCustomers() após operação
```

---

## 14. EXTENSÕES FUTURAS

### 14.1 Estrutura Preparada Para

**Machine Learning**:
```typescript
// Substituir regras por modelo treinado
class MLIntelligenceService extends IntelligenceService {
  static async calculateCustomerScore(
    customer: Customer,
    ...
  ): Promise<CustomerScore> {
    // Chamar API de ML
    const prediction = await fetch('/api/ml/score', {
      method: 'POST',
      body: JSON.stringify({ customer, ... })
    });
    return prediction.json();
  }
}
```

**Notificações WhatsApp**:
```typescript
async function sendPaymentReminder(installment: Installment) {
  await fetch('/api/whatsapp/send', {
    method: 'POST',
    body: JSON.stringify({
      phone: customer.phone,
      message: `Olá! Sua parcela vence em 2 dias...`
    })
  });
}
```

---

## 15. REFERÊNCIAS

### 15.1 Documentação Oficial

- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Supabase](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Recharts](https://recharts.org/)
- [Lucide Icons](https://lucide.dev/)

### 15.2 Arquivos Importantes

```
/src/services/intelligence.ts     # Lógica de IA
/src/types/index.ts                # Todas as interfaces
/supabase/migrations/              # Schema do banco
/RELATORIO_SISTEMA.md              # Visão geral
```

---

**Documentação criada em**: 2026-01-05
**Versão do Sistema**: 1.0.0
**Última atualização**: Build final com módulo de IA

---

*Esta documentação foi criada para desenvolvedores que precisam entender, manter ou estender o sistema CrediFlow.*
