# 💰 CrediFlow

> **Venda parcelado, receba em dia**

Sistema SaaS completo de crediário, cobrança digital e controle financeiro para pequenos e médios comerciantes.

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)]()
[![React](https://img.shields.io/badge/React-18.3-61dafb)]()
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green)]()

---

## 📋 Sobre o Projeto

O **CrediFlow** é uma solução completa para comerciantes que desejam oferecer crediário aos seus clientes de forma organizada e segura. O sistema inclui:

- 🧾 Gestão de vendas parceladas
- 👥 Controle de clientes
- 💳 Registro de pagamentos
- 📊 Relatórios financeiros
- 🧠 **Módulo de Inteligência Artificial** para análise de inadimplência e score de crédito
- 📈 Previsão de fluxo de caixa
- 🎯 Insights e recomendações automáticas

---

## ✨ Principais Funcionalidades

### 🎯 Dashboard Inteligente
- Métricas em tempo real
- Gráficos de fluxo de caixa
- Alertas de inadimplência
- Resumo financeiro completo

### 👤 Gestão de Clientes
- CRUD completo
- **Score de crédito automático** (0-100)
- Classificação de risco (baixo, médio, alto)
- Histórico de compras e pagamentos
- Busca e filtros avançados

### 💰 Vendas e Crediário
- Criação de vendas parceladas
- Geração automática de parcelas
- Status em tempo real
- Geração de links de pagamento
- Múltiplos métodos de pagamento

### 📊 Controle Financeiro
- Receitas e despesas
- Fluxo de caixa
- Filtros por período
- Categorização de despesas
- Saldo em tempo real

### 🧠 Inteligência e Insights (NOVO)
- **Score de clientes** baseado em comportamento
- **Previsão de recebimentos** (7, 15 e 30 dias)
- **Insights automáticos** contextualizados
- **Recomendações personalizadas** para reduzir inadimplência
- Análise de padrões de pagamento
- Identificação de clientes de risco

### 📈 Relatórios
- Relatórios de vendas (12 meses)
- Top clientes
- Taxa de inadimplência
- Taxa de crescimento
- Exportação para CSV

---

## 🚀 Tecnologias Utilizadas

### Frontend
- **React 18.3** - Framework UI
- **TypeScript 5.5** - Tipagem estática
- **Tailwind CSS 3.4** - Estilização
- **Vite 5.4** - Build tool
- **Recharts 3.6** - Gráficos
- **Lucide React** - Ícones

### Backend & Database
- **Supabase** - Backend as a Service
- **PostgreSQL** - Banco de dados
- **Row Level Security (RLS)** - Segurança multi-tenant
- **Supabase Auth** - Autenticação JWT

---

## 📦 Instalação

### Pré-requisitos
- Node.js 18+
- npm ou yarn
- Conta no Supabase (gratuita)

### Passo a Passo

1. **Clone o repositório**
```bash
git clone https://github.com/seu-usuario/crediflow.git
cd crediflow
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure as variáveis de ambiente**

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_publica
```

4. **Execute as migrações do banco**

No painel do Supabase, execute o SQL em:
```
supabase/migrations/20260104132926_create_crediflow_schema.sql
```

5. **Inicie o servidor de desenvolvimento**
```bash
npm run dev
```

6. **Acesse o sistema**
```
http://localhost:5173
```

---

## 🏗️ Estrutura do Projeto

```
crediflow/
├── src/
│   ├── components/          # Componentes reutilizáveis
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Layout.tsx
│   │   ├── InsightCard.tsx  # NOVO
│   │   └── ScoreBadge.tsx   # NOVO
│   │
│   ├── pages/              # Páginas da aplicação
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Customers.tsx
│   │   ├── Sales.tsx
│   │   ├── Financial.tsx
│   │   ├── Insights.tsx    # NOVO - Módulo de IA
│   │   └── Reports.tsx
│   │
│   ├── services/           # Lógica de negócio
│   │   └── intelligence.ts # NOVO - Serviço de IA
│   │
│   ├── context/            # Contextos React
│   │   └── AuthContext.tsx
│   │
│   ├── lib/                # Configurações
│   │   └── supabase.ts
│   │
│   ├── types/              # TypeScript types
│   │   └── index.ts
│   │
│   └── App.tsx             # Componente raiz
│
├── supabase/
│   └── migrations/         # Migrações do banco
│
├── RELATORIO_SISTEMA.md    # Relatório completo
├── DOCUMENTACAO_TECNICA.md # Docs para devs
└── README.md               # Este arquivo
```

---

## 🧠 Módulo de Inteligência - Destaques

### Score de Clientes (0-100)

O sistema calcula automaticamente um score de crédito para cada cliente baseado em:

- ✅ Histórico de pagamentos
- ✅ Quantidade de atrasos
- ✅ Tempo médio de atraso
- ✅ Volume de compras
- ✅ Frequência de compras

**Classificação de Risco**:
- 🟢 **70-100**: Baixo Risco (bom pagador)
- 🟠 **40-69**: Médio Risco (atenção)
- 🔴 **0-39**: Alto Risco (restringir crédito)

### Previsão de Fluxo de Caixa

Prevê recebimentos futuros com base em:
- Parcelas pendentes
- Histórico de pagamentos
- Taxa de inadimplência
- Acurácia ajustada automaticamente

### Insights Automáticos

O sistema gera automaticamente alertas como:
- 🚨 "Sua inadimplência aumentou 15% este mês"
- ⚠️ "5 clientes de alto risco representam 60% dos débitos"
- 💡 "Seu melhor dia de recebimento é sexta-feira"
- 📊 "Parcelamentos acima de 6x têm maior risco"

### Recomendações Personalizadas

Sugestões automáticas para:
- Limitar crédito para clientes de risco
- Ajustar datas de vencimento
- Ações de cobrança preventiva
- Revisar política de crédito

---

## 🔒 Segurança

### Row Level Security (RLS)

Todas as tabelas possuem **RLS habilitado**, garantindo:

- ✅ Isolamento total entre lojas
- ✅ Cada lojista só acessa seus próprios dados
- ✅ Impossível vazamento de dados entre usuários
- ✅ Segurança a nível de banco de dados

### Autenticação

- JWT via Supabase Auth
- Sessões gerenciadas automaticamente
- Logout seguro
- Refresh token automático

---

## 📊 Screenshots

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Gestão de Clientes com Score
![Clientes](docs/screenshots/customers.png)

### Módulo de Insights
![Insights](docs/screenshots/insights.png)

### Relatórios
![Reports](docs/screenshots/reports.png)

---

## 🎯 Roadmap

### ✅ Fase 1 - MVP (Concluído)
- [x] Autenticação e cadastro
- [x] Gestão de clientes
- [x] Vendas parceladas
- [x] Controle financeiro
- [x] Relatórios básicos

### ✅ Fase 2 - Inteligência (Concluído)
- [x] Score de clientes
- [x] Previsão de fluxo de caixa
- [x] Insights automáticos
- [x] Recomendações personalizadas

### 🚧 Fase 3 - Integrações (Próximo)
- [ ] WhatsApp Business API
- [ ] Gateway de pagamento (Mercado Pago)
- [ ] Emissão de carnê PDF
- [ ] Notificações push

### 🔮 Fase 4 - Machine Learning
- [ ] Modelo de previsão de inadimplência
- [ ] Análise preditiva de churn
- [ ] Recomendações com IA

---

## 🤝 Como Contribuir

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/NovaFuncionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/NovaFuncionalidade`)
5. Abra um Pull Request

---

## 📝 Documentação Adicional

- 📄 [Relatório Completo do Sistema](RELATORIO_SISTEMA.md)
- 💻 [Documentação Técnica para Desenvolvedores](DOCUMENTACAO_TECNICA.md)
- 🗄️ [Schema do Banco de Dados](supabase/migrations/)

---

## 🐛 Reportar Bugs

Encontrou um bug? Abra uma issue em:
```
https://github.com/seu-usuario/crediflow/issues
```

---

## 📧 Contato

- **Email**: contato@crediflow.com
- **Website**: https://crediflow.com

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 🎉 Agradecimentos

- [Supabase](https://supabase.com) - Backend as a Service
- [Tailwind CSS](https://tailwindcss.com) - Framework CSS
- [Recharts](https://recharts.org) - Biblioteca de gráficos
- [Lucide](https://lucide.dev) - Ícones

---

## 📊 Status do Projeto

**Versão**: 1.0.0
**Status**: ✅ Produção
**Última atualização**: Janeiro 2026

---

<div align="center">

**Feito com ❤️ para pequenos e médios comerciantes**

[⬆ Voltar ao topo](#-crediflow)

</div>
