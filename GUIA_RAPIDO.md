# 🚀 CrediFlow - Guia Rápido de Início

## ⚡ Setup em 5 Minutos

### 1️⃣ Clone e Instale
```bash
git clone https://github.com/seu-usuario/crediflow.git
cd crediflow
npm install
```

### 2️⃣ Configure Supabase
1. Acesse [supabase.com](https://supabase.com) e crie um projeto gratuito
2. No painel do Supabase, vá em **SQL Editor**
3. Cole o conteúdo de `supabase/migrations/20260104132926_create_crediflow_schema.sql`
4. Execute a migração

### 3️⃣ Configure Variáveis de Ambiente
Crie `.env` na raiz:
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon
```

💡 **Onde encontrar essas chaves?**
- Supabase Dashboard > Settings > API
- Copie "Project URL" e "anon public"

### 4️⃣ Execute
```bash
npm run dev
```

### 5️⃣ Acesse
Abra [http://localhost:5173](http://localhost:5173)

✅ **Pronto! Sistema rodando!**

---

## 📱 Primeiro Acesso

### Criar Conta
1. Clique em "Cadastre-se"
2. Preencha:
   - Nome da loja
   - Telefone
   - Email
   - Senha (mínimo 6 caracteres)
3. Clique em "Criar Conta"

### Fazer Login
1. Use o email e senha cadastrados
2. Clique em "Entrar"

---

## 🎯 Fluxo Básico de Uso

### 1. Cadastrar Cliente
1. Menu lateral → **Clientes**
2. Clique em **Novo Cliente**
3. Preencha os dados:
   - Nome
   - Telefone (WhatsApp)
   - CPF/CNPJ (opcional)
   - Endereço (opcional)
4. Clique em **Criar Cliente**

### 2. Criar Venda Parcelada
1. Menu lateral → **Vendas**
2. Clique em **Nova Venda**
3. Selecione o cliente
4. Digite o valor total (ex: 1000)
5. Quantidade de parcelas (ex: 10)
6. Data do primeiro vencimento
7. Descrição (opcional)
8. Clique em **Criar Venda**

✨ **Parcelas geradas automaticamente!**

### 3. Registrar Pagamento
1. Menu lateral → **Vendas**
2. Aba **Parcelas**
3. Encontre a parcela pendente
4. Clique em **Marcar como Paga**

📊 **Dashboard atualiza automaticamente!**

### 4. Ver Insights
1. Menu lateral → **Insights**
2. Veja:
   - Score médio dos clientes
   - Previsão de recebimentos
   - Alertas de inadimplência
   - Recomendações automáticas

---

## 💡 Dicas Úteis

### Buscar Clientes
Use a barra de busca na página de Clientes:
- Por nome
- Por telefone
- Por CPF/CNPJ

### Ver Score do Cliente
O score aparece automaticamente em cada card de cliente:
- 🟢 Verde (70-100): Baixo risco
- 🟠 Laranja (40-69): Médio risco
- 🔴 Vermelho (0-39): Alto risco

### Gerar Link de Pagamento
1. Vá em **Vendas** → Aba **Parcelas**
2. Clique em **Gerar Link**
3. Link copiado automaticamente
4. Envie para o cliente via WhatsApp

### Adicionar Despesa
1. Menu lateral → **Financeiro**
2. Clique em **Nova Despesa**
3. Preencha:
   - Descrição (ex: Aluguel)
   - Valor
   - Data
   - Categoria (opcional)
4. Clique em **Criar Despesa**

### Exportar Relatório
1. Menu lateral → **Relatórios**
2. Clique em **Exportar CSV**
3. Arquivo baixado automaticamente

---

## 🎨 Navegação do Sistema

```
┌─────────────────┐
│   Dashboard     │ ← Visão geral e métricas
├─────────────────┤
│   Clientes      │ ← CRUD de clientes + Score
├─────────────────┤
│   Vendas        │ ← Criar vendas e ver parcelas
├─────────────────┤
│   Financeiro    │ ← Receitas, despesas e fluxo
├─────────────────┤
│   Insights      │ ← IA, previsões e recomendações
├─────────────────┤
│   Relatórios    │ ← Análises e exportação
└─────────────────┘
```

---

## 🧠 Entendendo o Score de Clientes

O sistema calcula automaticamente um score de 0 a 100 para cada cliente.

### Como funciona?

**Pontuação Base**: 100 pontos

**Você PERDE pontos por**:
- ❌ Ter atrasos nos pagamentos
- ❌ Atrasar muitos dias
- ❌ Pagar pouco do valor total

**Você GANHA pontos por**:
- ✅ Pagar em dia
- ✅ Comprar com frequência
- ✅ Ter comprado recentemente

### Como usar o score?

| Score | Risco | O que fazer? |
|-------|-------|-------------|
| 70-100 | 🟢 Baixo | Pode vender parcelado tranquilo |
| 40-69 | 🟠 Médio | Venda com entrada ou menos parcelas |
| 0-39 | 🔴 Alto | Exija entrada de 50% ou à vista |

---

## 📊 Previsão de Fluxo de Caixa

### Como funciona?

O sistema analisa:
1. Parcelas pendentes com vencimento futuro
2. Seu histórico de recebimento
3. Calcula a probabilidade de cada parcela ser paga

### Exemplo:

**Cenário**: Você tem R$ 10.000 para receber nos próximos 30 dias

**Histórico**: Você recebe, em média, 85% do previsto

**Previsão ajustada**: R$ 8.500

💡 **A previsão fica mais precisa com o tempo!**

---

## 🎯 Insights Automáticos

### Tipos de Insight

1. **🚨 Inadimplência Alta**
   - Quando: Taxa > 20%
   - Ação: Revisar clientes de risco

2. **⚠️ Clientes de Alto Risco**
   - Quando: Alto risco representa muito dos débitos
   - Ação: Restringir crédito

3. **💡 Melhor Dia de Pagamento**
   - Info: Dia da semana com mais recebimentos
   - Uso: Agende vencimentos para esse dia

4. **📊 Parcelamento Arriscado**
   - Quando: Muitas parcelas = mais inadimplência
   - Ação: Limitar quantidade de parcelas

---

## 🔧 Comandos Úteis

### Desenvolvimento
```bash
npm run dev          # Inicia servidor local
npm run build        # Build para produção
npm run preview      # Preview do build
npm run typecheck    # Verifica erros TypeScript
```

### Banco de Dados
```bash
# No painel do Supabase:
# SQL Editor → Nova query → Cole a migração → Run
```

---

## ❓ FAQ Rápido

**P: Como faço logout?**
R: Clique no botão com ícone de saída no canto superior direito

**P: Posso ter mais de uma loja?**
R: Não no momento. Cada email = 1 loja

**P: Os dados são seguros?**
R: Sim! Cada loja só vê seus próprios dados (RLS)

**P: O score é em tempo real?**
R: Sim! Atualiza automaticamente após cada pagamento

**P: Posso deletar uma venda?**
R: Sim, mas cuidado! Deleta todas as parcelas também

**P: Como marco parcela atrasada?**
R: Automático! Sistema verifica data de vencimento

**P: Tem app mobile?**
R: Ainda não, mas o site é responsivo

---

## 🆘 Problemas Comuns

### ❌ "Supabase URL is not defined"
**Solução**: Verifique se o arquivo `.env` existe e tem as variáveis corretas

### ❌ "Cannot read property of undefined"
**Solução**: Aguarde o carregamento. Se persistir, faça logout/login

### ❌ "Row level security policy violation"
**Solução**: Verifique se as migrações foram executadas corretamente

### ❌ Score não aparece
**Solução**: Cliente precisa ter pelo menos 1 venda cadastrada

---

## 📚 Quer Saber Mais?

- 📄 **Documentação Completa**: [RELATORIO_SISTEMA.md](RELATORIO_SISTEMA.md)
- 💻 **Guia Técnico**: [DOCUMENTACAO_TECNICA.md](DOCUMENTACAO_TECNICA.md)
- 📖 **README**: [README.md](README.md)

---

## 🎓 Tutorial em Vídeo

*(Em breve)*

---

## 💬 Suporte

Precisa de ajuda?
- 📧 Email: suporte@crediflow.com
- 💬 WhatsApp: (11) 99999-9999

---

<div align="center">

**🎉 Parabéns! Você está pronto para usar o CrediFlow!**

[⬆ Voltar ao topo](#-crediflow---guia-rápido-de-início)

</div>
