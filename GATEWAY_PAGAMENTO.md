# Sistema de Gateway de Pagamento - CrediFlow

## 📋 Visão Geral

O CrediFlow agora suporta configuração individual de pagamentos para cada lojista. Cada loja pode:
- ✅ Cadastrar seus próprios dados bancários (PIX, conta corrente)
- ✅ Integrar com gateways de pagamento (Stripe, Mercado Pago, PagSeguro, Asaas)
- ✅ Receber pagamentos diretamente em sua conta
- ✅ Escolher quais métodos de pagamento aceitar
- ✅ Gerar links de pagamento automaticamente
- ✅ Receber confirmação automática via webhook

---

## 🏗️ Arquitetura do Sistema

### **Fluxo de Pagamento Online:**

```
1. Cliente acessa link de pagamento
        ↓
2. Sistema carrega configuração da loja
        ↓
3. Pagamento processado via gateway da loja
        ↓
4. Dinheiro vai DIRETO para conta do lojista
        ↓
5. Gateway envia webhook confirmando
        ↓
6. Sistema marca parcela como paga automaticamente
```

### **Tabelas do Banco de Dados:**

#### 1. **payment_gateway_config**
Armazena credenciais e configurações dos gateways de pagamento

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid | Identificador único |
| `store_id` | uuid | Loja proprietária |
| `gateway_type` | text | stripe, mercadopago, pagseguro, asaas |
| `is_active` | boolean | Se o gateway está ativo |
| `api_key` | text | Chave API (criptografada) |
| `api_secret` | text | Secret (criptografado) |
| `webhook_secret` | text | Secret para validar webhooks |
| `config_data` | jsonb | Configurações adicionais |

#### 2. **store_bank_accounts**
Dados bancários da loja para recebimentos manuais

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid | Identificador único |
| `store_id` | uuid | Loja proprietária |
| `account_type` | text | pix, bank_account, checking, savings |
| `bank_name` | text | Nome do banco |
| `bank_code` | text | Código do banco (ex: 001 - Banco do Brasil) |
| `agency` | text | Agência |
| `account_number` | text | Número da conta |
| `pix_key` | text | Chave PIX |
| `pix_key_type` | text | cpf, cnpj, email, phone, random |
| `account_holder_name` | text | Nome do titular |
| `account_holder_document` | text | CPF/CNPJ do titular |
| `is_default` | boolean | Conta padrão |
| `is_active` | boolean | Se está ativa |

#### 3. **payment_transactions**
Rastreamento de todas as transações online

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | uuid | Identificador único |
| `store_id` | uuid | Loja |
| `installment_id` | uuid | Parcela sendo paga |
| `gateway_type` | text | Gateway utilizado |
| `transaction_id` | text | ID na plataforma de pagamento |
| `payment_method` | text | pix, credit_card, debit_card, boleto |
| `amount` | numeric | Valor da transação |
| `fee_amount` | numeric | Taxa cobrada pelo gateway |
| `net_amount` | numeric | Valor líquido para o lojista |
| `status` | text | pending, processing, paid, failed, refunded |
| `payment_url` | text | URL para pagamento |
| `qr_code` | text | Código PIX Copia e Cola |
| `qr_code_base64` | text | QR Code em imagem base64 |
| `expires_at` | timestamp | Validade do link |
| `paid_at` | timestamp | Data do pagamento |
| `webhook_received_at` | timestamp | Quando webhook foi recebido |

#### 4. **store_settings** (atualizada)
Configurações gerais de pagamento

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `enable_online_payment` | boolean | Habilita pagamento online |
| `accepted_payment_methods` | text[] | Métodos aceitos ['pix', 'credit_card', 'boleto'] |
| `payment_terms` | text | Termos de pagamento |
| `auto_confirm_payment` | boolean | Confirma automaticamente via webhook |

---

## 🔧 Como Configurar (Para Lojistas)

### **Opção 1: Pagamento via PIX/Transferência Manual**

1. Acesse **Configurações → Pagamentos**
2. Clique em **"Adicionar Conta Bancária"**
3. Preencha seus dados:
   - Tipo de conta (PIX, Conta Corrente, Poupança)
   - Chave PIX (CPF, CNPJ, email, telefone ou chave aleatória)
   - Dados bancários (banco, agência, conta)
   - Nome e documento do titular
4. Marque como conta padrão
5. Salve

**Como funciona:**
- Cliente vê link de pagamento com seus dados PIX/bancários
- Cliente faz transferência manualmente
- Você confirma o pagamento no sistema

### **Opção 2: Pagamento Online Automatizado**

#### **Mercado Pago** (Recomendado - Fácil)

1. Crie conta no [Mercado Pago](https://www.mercadopago.com.br)
2. Acesse **Seu negócio → Configurações → Credenciais**
3. Copie:
   - **Public Key** (Chave Pública)
   - **Access Token** (Token de Acesso)
4. No CrediFlow:
   - Vá em **Configurações → Gateway de Pagamento**
   - Selecione **Mercado Pago**
   - Cole suas credenciais
   - Ative o gateway
5. Pronto! Links de pagamento serão gerados automaticamente

**Taxas Mercado Pago:**
- PIX: ~1% por transação
- Cartão de Crédito: ~3.99% + R$0,40
- Boleto: ~R$3,49 por boleto

#### **Stripe** (Internacional)

1. Crie conta no [Stripe](https://stripe.com)
2. Acesse **Developers → API Keys**
3. Copie:
   - **Publishable Key**
   - **Secret Key**
4. Configure webhook endpoint:
   - URL: `https://seu-dominio.com/webhooks/stripe`
   - Eventos: `payment_intent.succeeded`, `payment_intent.failed`
5. No CrediFlow:
   - Vá em **Configurações → Gateway de Pagamento**
   - Selecione **Stripe**
   - Cole suas credenciais e webhook secret
   - Ative o gateway

**Taxas Stripe:**
- 3.9% + R$0,39 por transação bem-sucedida

#### **PagSeguro / PagBank**

1. Crie conta no [PagSeguro](https://pagseguro.uol.com.br)
2. Acesse **Integrações → Token de Segurança**
3. Gere um token
4. No CrediFlow:
   - Vá em **Configurações → Gateway de Pagamento**
   - Selecione **PagSeguro**
   - Cole seu token
   - Configure email da conta
   - Ative o gateway

**Taxas PagSeguro:**
- PIX: 0,99% por transação
- Débito: 2,99%
- Crédito à vista: 3,99%

#### **Asaas** (Para Empresas)

1. Crie conta no [Asaas](https://www.asaas.com)
2. Acesse **Integrações → API Key**
3. Copie sua API Key
4. No CrediFlow:
   - Vá em **Configurações → Gateway de Pagamento**
   - Selecione **Asaas**
   - Cole sua API Key
   - Ative o gateway

**Taxas Asaas:**
- PIX: R$1,00 por transação
- Boleto: R$2,00 por boleto
- Cartão: 2,99% por transação

---

## 💰 Comparativo de Gateways

| Gateway | Melhor Para | PIX | Cartão | Boleto | Webhook |
|---------|-------------|-----|--------|--------|---------|
| **Mercado Pago** | Pequenos negócios | ✅ ~1% | ✅ 3.99% | ✅ R$3,49 | ✅ Automático |
| **Stripe** | E-commerce | ❌ Não | ✅ 3.9% | ❌ Não | ✅ Automático |
| **PagSeguro** | Iniciantes | ✅ 0.99% | ✅ 3.99% | ✅ R$3,00 | ✅ Automático |
| **Asaas** | Empresas | ✅ R$1,00 | ✅ 2.99% | ✅ R$2,00 | ✅ Automático |
| **PIX Manual** | Sem taxas | ✅ Grátis | ❌ | ❌ | ❌ Manual |

---

## 🔐 Segurança

### **Dados Protegidos:**
- ✅ Todas as chaves API são armazenadas de forma segura
- ✅ Row Level Security (RLS) - cada loja só vê seus dados
- ✅ Webhooks validados com secret
- ✅ Conexões HTTPS obrigatórias

### **Boas Práticas:**
- ✅ Nunca compartilhe suas chaves API
- ✅ Use ambiente de sandbox/teste antes de produção
- ✅ Configure webhooks corretamente
- ✅ Monitore transações regularmente

---

## 🚀 Fluxo Técnico (Para Desenvolvedores)

### **1. Gerar Link de Pagamento**

```typescript
// Edge Function: generate-payment-link
async function generatePaymentLink(installmentId: string) {
  // 1. Buscar parcela e loja
  const installment = await getInstallment(installmentId);
  const store = await getStore(installment.store_id);

  // 2. Buscar gateway ativo da loja
  const gateway = await getActiveGateway(store.id);

  // 3. Criar transação no gateway
  let transaction;
  switch(gateway.gateway_type) {
    case 'mercadopago':
      transaction = await createMercadoPagoPayment(installment, gateway);
      break;
    case 'stripe':
      transaction = await createStripePayment(installment, gateway);
      break;
    // ... outros gateways
  }

  // 4. Salvar transaction no banco
  await saveTransaction({
    store_id: store.id,
    installment_id: installment.id,
    gateway_type: gateway.gateway_type,
    transaction_id: transaction.id,
    amount: installment.amount,
    payment_url: transaction.payment_url,
    qr_code: transaction.qr_code,
    expires_at: transaction.expires_at,
    status: 'pending'
  });

  // 5. Retornar link
  return transaction.payment_url;
}
```

### **2. Receber Webhook**

```typescript
// Edge Function: webhook-handler
async function handleWebhook(req: Request) {
  const gatewayType = req.headers.get('x-gateway-type');
  const signature = req.headers.get('x-signature');

  // 1. Validar webhook
  const isValid = await validateWebhook(gatewayType, signature);
  if (!isValid) return new Response('Unauthorized', { status: 401 });

  // 2. Processar evento
  const event = await req.json();

  if (event.type === 'payment.succeeded') {
    // 3. Buscar transação
    const transaction = await getTransactionByGatewayId(event.id);

    // 4. Atualizar status
    await updateTransaction(transaction.id, {
      status: 'paid',
      paid_at: new Date(),
      webhook_received_at: new Date()
    });

    // 5. Marcar parcela como paga
    await updateInstallment(transaction.installment_id, {
      status: 'paid',
      paid_date: new Date(),
      payment_method: event.payment_method
    });

    // 6. Notificar cliente
    await sendPaymentConfirmation(transaction.installment_id);
  }

  return new Response('OK', { status: 200 });
}
```

---

## 📊 Relatórios e Conciliação

O sistema registra todas as transações permitindo:
- Ver taxas cobradas por cada gateway
- Calcular valor líquido recebido
- Gerar relatórios de recebimentos
- Conciliar pagamentos automaticamente
- Exportar para contabilidade

---

## ❓ Perguntas Frequentes

**Q: O dinheiro passa pelo CrediFlow?**
A: NÃO! O dinheiro vai direto da conta do cliente para sua conta. CrediFlow apenas gera o link e confirma o pagamento.

**Q: Preciso pagar algo ao CrediFlow para usar gateway?**
A: Não, você paga apenas as taxas do gateway escolhido (Mercado Pago, Stripe, etc).

**Q: Posso usar mais de um gateway?**
A: Sim! Você pode configurar vários e escolher qual usar.

**Q: E se o cliente não pagar online?**
A: Você pode confirmar o pagamento manualmente quando receber por outro meio.

**Q: Como sei que o pagamento foi confirmado?**
A: O sistema recebe webhook automático do gateway e marca a parcela como paga.

**Q: Posso usar PIX sem gateway?**
A: Sim! Cadastre sua chave PIX e o cliente verá na tela de pagamento.

---

## 🎯 Próximos Passos

1. Implementar interface visual para configuração
2. Criar edge functions para cada gateway
3. Implementar webhooks
4. Criar tela de pagamento para o cliente
5. Adicionar QR Code PIX dinâmico
6. Relatório de transações e taxas
