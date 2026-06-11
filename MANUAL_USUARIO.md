# 📘 Manual do Usuário - CrediFlow

## Guia Completo de Uso do Sistema

Versão: 2.0
Última atualização: Fevereiro 2026

---

## 📑 Índice

1. [Visão Geral](#visão-geral)
2. [Dashboard](#dashboard)
3. [Gestão de Clientes](#gestão-de-clientes)
4. [Vendas e Parcelamentos](#vendas-e-parcelamentos)
5. [Financeiro](#financeiro)
6. [Transações](#transações)
7. [Análise de Crédito](#análise-de-crédito)
8. [Inteligência de Negócios](#inteligência-de-negócios)
9. [Inteligência Estratégica](#inteligência-estratégica)
10. [Mensagens](#mensagens)
11. [Produtos](#produtos)
12. [Relatórios](#relatórios)
13. [Configurações](#configurações)
14. [Ferramentas Administrativas](#ferramentas-administrativas)
15. [Portal do Cliente](#portal-do-cliente)
16. [Gestão de Assinatura](#gestão-de-assinatura)

---

## 🎯 Visão Geral

### O que é o CrediFlow?

CrediFlow é um sistema completo de gestão de crédito e vendas parceladas, desenvolvido para pequenos e médios negócios que vendem a prazo. O sistema oferece:

- ✅ Controle completo de clientes e vendas
- ✅ Gestão de parcelas e cobranças
- ✅ Análise de crédito com IA
- ✅ Inteligência de negócios avançada
- ✅ Portal do cliente integrado
- ✅ Pagamentos via PIX
- ✅ Notificações WhatsApp
- ✅ Relatórios e análises

### Como Acessar

**Loja/Administrador:**
- URL: `https://seu-dominio.com/login`
- Login com email e senha

**Clientes:**
- URL: `https://seu-dominio.com/customer/login`
- Login com CPF e senha (4 dígitos do CPF)

---

## 📊 Dashboard

### Para que serve?

O Dashboard é a tela inicial do sistema, oferecendo uma visão geral e consolidada do seu negócio em tempo real.

### Principais Informações

#### 📈 Métricas Principais
- **Total de Vendas:** Soma de todas as vendas realizadas
- **Recebido:** Valor total de parcelas pagas
- **A Receber:** Valor pendente de recebimento
- **Em Atraso:** Valor de parcelas vencidas

#### 👥 Informações de Clientes
- Total de clientes cadastrados
- Clientes ativos vs. bloqueados
- Novos clientes no período

#### 📅 Próximos Vencimentos
- Lista das próximas 10 parcelas a vencer
- Cliente, valor e data de vencimento
- Status atual de cada parcela

#### 💡 Insights e Alertas
- Alertas de inadimplência alta
- Clientes de alto risco
- Oportunidades de cobrança preventiva
- Recomendações estratégicas

### Como Usar

1. **Acesse o sistema** e você será direcionado ao Dashboard
2. **Monitore as métricas** diariamente
3. **Clique nos cards** para navegar para detalhes
4. **Acompanhe os vencimentos** e tome ações preventivas
5. **Leia os insights** gerados pela IA

### Casos de Uso

- **Abertura diária:** Verificar saúde financeira do negócio
- **Planejamento de cobrança:** Ver quem precisa ser contatado
- **Tomada de decisão:** Análise rápida para decisões estratégicas

---

## 👥 Gestão de Clientes

### Para que serve?

Módulo completo para cadastrar, gerenciar e analisar seus clientes.

### Funcionalidades

#### 📝 Cadastro de Clientes
**Como cadastrar:**
1. Acesse **Clientes** no menu lateral
2. Clique em **Adicionar Cliente**
3. Preencha os dados:
   - Nome completo
   - CPF (validado automaticamente)
   - Telefone (formato WhatsApp)
   - Email
   - Endereço completo
4. Clique em **Salvar**

**Importante:**
- CPF é validado e não permite duplicatas
- Telefone será usado para notificações WhatsApp
- Email é usado para acesso ao portal do cliente

#### 📊 Score de Crédito

Cada cliente possui um score calculado automaticamente:

- **0-39 pontos:** 🔴 Alto Risco
- **40-69 pontos:** 🟡 Risco Médio
- **70-100 pontos:** 🟢 Baixo Risco

**Fatores que afetam o score:**
- Taxa de atrasos
- Dias médios de atraso
- Taxa de pagamento
- Número de compras
- Recência da última compra

#### 🔍 Visualização de Cliente

Clique em um cliente para ver:

**Aba Vendas:**
- Histórico completo de compras
- Valor total comprado
- Status de cada venda

**Aba Parcelas:**
- Todas as parcelas (pagas, pendentes, atrasadas)
- Valor de cada parcela
- Datas de vencimento e pagamento
- Opção de registrar pagamento

**Aba Inadimplência:**
- Parcelas em atraso
- Valor total em atraso
- Dias de atraso
- Botões de ação:
  - 📧 Enviar lembrete via WhatsApp
  - 🤝 Abrir negociação
  - 📄 Gerar carnê de parcelas

**Aba Negociações:**
- Histórico de renegociações
- Status de cada acordo
- Valores negociados
- Condições acordadas

#### 🛠️ Ações Disponíveis

**Bloquear/Desbloquear Cliente:**
- Cliente bloqueado não pode fazer novas compras
- Use para clientes com inadimplência crítica

**Exportar Dados:**
- Exportar lista de clientes em CSV
- Útil para análises externas

### Casos de Uso

**Antes de uma venda:**
1. Consulte o cliente
2. Verifique o score de crédito
3. Analise histórico de pagamentos
4. Decida condições da venda

**Durante cobrança:**
1. Filtre clientes com parcelas atrasadas
2. Veja dias de atraso
3. Envie lembretes pelo WhatsApp
4. Abra negociação se necessário

---

## 💰 Vendas e Parcelamentos

### Para que serve?

Registrar vendas a prazo com parcelamento automático e controle completo.

### Como Registrar uma Venda

1. Acesse **Vendas** no menu
2. Clique em **Nova Venda**
3. Preencha os dados:

**Informações da Venda:**
- **Cliente:** Selecione o cliente (veja o score ao lado)
- **Valor Total:** Valor total da venda
- **Entrada:** Valor pago no ato (opcional)
- **Número de Parcelas:** Quantidade de parcelas
- **Data Primeiro Vencimento:** Data da 1ª parcela
- **Descrição:** Produto/serviço vendido

4. O sistema calcula automaticamente:
   - Valor das parcelas
   - Datas de vencimento
   - Valor a prazo

5. Clique em **Salvar Venda**

### Funcionalidades Avançadas

#### 📅 Parcelamento Automático
- Sistema cria automaticamente todas as parcelas
- Datas calculadas mensalmente
- Status inicializado como "Pendente"

#### 💳 Registro de Entrada
- Se houver entrada, sistema cria parcela #0
- Marca automaticamente como paga
- Desconta do valor total a parcelar

#### 🔔 Notificações Automáticas
- Cliente recebe confirmação da venda
- Lembretes de vencimento (opcional)
- Avisos de atraso

### Visualização de Vendas

**Lista de Vendas:**
- Todas as vendas realizadas
- Cliente, valor, data e status
- Total pago vs. total a pagar

**Detalhes da Venda:**
- Informações completas
- Lista de parcelas
- Status de cada parcela
- Opção de registrar pagamentos

### Casos de Uso

**Venda à vista no crédito:**
```
Valor: R$ 1.000
Entrada: R$ 300
Parcelas: 7x
Resultado: 7 parcelas de R$ 100
```

**Venda totalmente parcelada:**
```
Valor: R$ 1.200
Entrada: R$ 0
Parcelas: 12x
Resultado: 12 parcelas de R$ 100
```

**Venda para cliente novo:**
1. Cadastre o cliente primeiro
2. Volte para vendas
3. Faça a venda normalmente

---

## 💵 Financeiro

### Para que serve?

Controle completo do fluxo de caixa, recebimentos e previsões financeiras.

### Painéis Disponíveis

#### 📊 Visão Geral Financeira

**Métricas Principais:**
- Receita Total do Mês
- Taxa de Recebimento
- Inadimplência Atual
- Crescimento vs. Mês Anterior

**Gráfico de Evolução:**
- Receita mensal nos últimos 6 meses
- Tendência de crescimento
- Comparativo com períodos anteriores

#### 📅 Previsão de Fluxo de Caixa

**Próximos 7 dias:**
- Valor esperado de recebimentos
- Parcelas que vencem
- Taxa de conversão prevista

**Próximos 15 dias:**
- Projeção de curto prazo
- Planejamento de capital de giro

**Próximos 30 dias:**
- Planejamento mensal
- Previsão de entrada de caixa

**Acurácia da Previsão:**
- Comparativo previsto vs. realizado
- Ajuste automático baseado em histórico
- Melhora com o tempo de uso

#### 💳 Parcelas a Vencer Hoje

Lista todas as parcelas com vencimento hoje:
- Cliente
- Valor
- Número da parcela
- Status de pagamento
- Ação rápida de registrar pagamento

### Registro de Pagamentos

**Como registrar um pagamento:**

1. Na lista de parcelas, clique em **Registrar Pagamento**
2. Confirme o valor (ou ajuste se necessário)
3. Clique em **Confirmar**
4. Sistema atualiza:
   - Status da parcela para "Paga"
   - Data de pagamento
   - Métricas financeiras
   - Score do cliente

**Pagamento de múltiplas parcelas:**
1. Vá para o cliente específico
2. Aba "Parcelas"
3. Registre cada parcela individualmente
4. Ou use "Negociação" para pagamento em lote

### Casos de Uso

**Planejamento diário:**
- Abra a aba "Financeiro"
- Veja o que vence hoje
- Faça cobrança preventiva
- Registre pagamentos conforme recebe

**Análise de saúde financeira:**
- Monitore taxa de recebimento
- Compare com mês anterior
- Identifique tendências de piora
- Tome ações corretivas

**Previsão de caixa:**
- Use para planejar compras
- Avaliar capacidade de investimento
- Negociar com fornecedores

---

## 🔄 Transações

### Para que serve?

Histórico completo de todas as transações financeiras do sistema.

### Informações Disponíveis

Cada transação mostra:
- **Cliente:** Nome do cliente
- **Valor:** Valor da transação
- **Data:** Data do pagamento
- **Método:** Forma de pagamento (PIX, Dinheiro, etc.)
- **Parcela:** Número da parcela (ex: 3/12)

### Filtros e Buscas

**Filtrar por:**
- Data (intervalo)
- Cliente específico
- Método de pagamento
- Valor mínimo/máximo

**Exportar:**
- Exportar transações em CSV
- Útil para contabilidade
- Relatórios para contador

### Casos de Uso

**Fechamento mensal:**
1. Filtre transações do mês
2. Exporte em CSV
3. Envie para contador
4. Concilie com banco

**Auditoria:**
- Verifique pagamentos de período específico
- Cruze com extratos bancários
- Identifique discrepâncias

**Análise de pagamento:**
- Veja método preferido dos clientes
- Analise dias de maior recebimento
- Otimize operação

---

## 🎯 Análise de Crédito

### Para que serve?

Sistema inteligente para avaliar risco de crédito e tomar decisões de aprovação de vendas.

### Funcionalidades

#### 📋 Formulário de Análise

**Como analisar crédito:**

1. Acesse **Análise de Crédito**
2. Clique em **Nova Análise**
3. Selecione o cliente
4. Preencha informações adicionais:
   - Valor solicitado
   - Número de parcelas desejadas
   - Observações adicionais

#### 🤖 Análise Automática com IA

Sistema avalia automaticamente:

**Fatores Analisados:**
- Score atual do cliente
- Histórico de pagamentos
- Inadimplência histórica
- Valor da dívida atual
- Capacidade de pagamento
- Perfil de risco

**Resultado da Análise:**

**🟢 Aprovado:**
- Cliente de baixo risco
- Histórico positivo
- Recomendação: Aprovar normalmente

**🟡 Aprovado com Restrições:**
- Risco moderado
- Recomendações:
  - Reduzir parcelas
  - Exigir entrada maior
  - Limitar valor

**🔴 Reprovado:**
- Alto risco
- Muitos atrasos
- Recomendação: Não aprovar ou exigir condições especiais

#### 📊 Relatório Detalhado

A IA gera relatório com:
- Avaliação de risco
- Recomendações específicas
- Condições sugeridas
- Alertas importantes
- Comparativo com outros clientes

### Histórico de Análises

Visualize todas as análises realizadas:
- Cliente analisado
- Data da análise
- Decisão tomada
- Responsável pela análise
- Resultado atual

### Casos de Uso

**Cliente novo pedindo crédito:**
1. Cadastre o cliente
2. Faça análise de crédito
3. Sistema avalia com base em CPF (consulta futura)
4. Tome decisão informada

**Cliente antigo quer aumentar limite:**
1. Abra nova análise
2. Sistema considera histórico completo
3. Veja recomendações
4. Aprove ou não com confiança

**Revisão periódica de crédito:**
1. Liste todos os clientes ativos
2. Analise os de médio risco
3. Ajuste limites conforme necessário

---

## 📈 Inteligência de Negócios

### Para que serve?

Análises avançadas e insights estratégicos sobre seu negócio usando IA.

### Painéis Disponíveis

#### 🎯 Visão Geral

**Métricas Principais:**
- Score de Saúde do Portfólio (0-100)
- Eficiência de Cobrança
- Taxa de Crescimento
- Concentração de Risco

**Interpretação:**
- **80-100:** Excelente - Negócio muito saudável
- **60-79:** Bom - Desempenho satisfatório
- **40-59:** Atenção - Requer melhorias
- **0-39:** Crítico - Ação urgente necessária

#### 💡 Insights Automáticos

Sistema gera insights priorizados:

**Tipos de Insights:**

**🔴 Perigo (Prioridade Alta):**
- "Taxa de inadimplência em 25%"
- "Aumento de 30% na inadimplência no último mês"
- Requer ação imediata

**🟡 Aviso (Prioridade Média):**
- "15 clientes de alto risco representam 30% dos débitos"
- "Parcelamentos em 12x têm 40% de inadimplência"
- Requer atenção

**🔵 Informativo (Prioridade Baixa):**
- "Melhor dia de recebimento: Sexta-feira"
- "Pico de vendas em Dezembro"
- Informação útil

**Ações Sugeridas:**
- Cada insight tem uma ação recomendada
- Clique na ação para executar
- Sistema guia você no processo

#### 🎯 Recomendações Estratégicas

**Categorias:**

**Gestão de Risco:**
- Limite de crédito sugerido por cliente
- Clientes que devem ser bloqueados
- Ajustes de política de crédito

**Cobrança:**
- Clientes prioritários para contato
- Momentos ideais para cobrar
- Estratégias de negociação

**Termos de Pagamento:**
- Ajuste de datas de vencimento
- Limites de parcelamento
- Entrada mínima sugerida

**Operacional:**
- Melhorias de processo
- Automações possíveis
- Otimizações

#### 📊 Análises Avançadas

**Sazonalidade:**
- Vendas por mês do ano
- Melhor dia da semana
- Padrões de pagamento
- Planeje compras e promoções

**Comportamento de Pagamento:**
- Clientes que pagam adiantado
- Clientes que sempre atrasam
- Dia preferido de pagamento
- Consistência de pagamento

**Previsão de Inadimplência:**
- Probabilidade de calote por cliente
- Fatores de risco
- Ações preventivas recomendadas
- Perda estimada

**Valor Vitalício do Cliente (CLV):**
- Quanto cada cliente vale
- Segmentação (Estrela, Ponto de Interrogação, Vaca Leiteira, Abacaxi)
- Clientes para investir
- Clientes para reavaliar

### Como Usar

**Revisão Semanal:**
1. Abra Inteligência de Negócios
2. Leia todos os insights novos
3. Execute ações recomendadas
4. Monitore mudanças no score

**Planejamento Mensal:**
1. Analise sazonalidade
2. Veja previsões
3. Ajuste estratégia
4. Prepare promoções

**Decisões Estratégicas:**
1. Consulte CLV antes de investir em cliente
2. Use previsão de inadimplência para crédito
3. Aplique recomendações da IA

---

## 🎯 Inteligência Estratégica

### Para que serve?

Sistema de IA conversacional para análises personalizadas e pesquisa de mercado.

### Funcionalidades

#### 🤖 Chat com IA Estratégica

**Como usar:**

1. Acesse **Inteligência Estratégica**
2. Digite sua pergunta na caixa de texto
3. Clique em **Enviar** ou pressione Enter
4. Aguarde a análise (pode levar alguns segundos)

**Exemplos de perguntas:**

```
"Como está a saúde financeira do meu negócio?"

"Quais clientes devo priorizar na cobrança?"

"Qual a melhor estratégia para reduzir inadimplência?"

"Análise o perfil do cliente João Silva"

"Como posso aumentar minhas vendas?"

"Quais são os riscos do meu portfólio?"
```

**Tipos de Análise:**

**Análise Financeira:**
- Saúde do negócio
- Fluxo de caixa
- Previsões
- Comparativos

**Análise de Clientes:**
- Perfil de risco
- Comportamento de pagamento
- Segmentação
- Recomendações personalizadas

**Análise Estratégica:**
- Oportunidades de crescimento
- Riscos identificados
- Melhorias operacionais
- Estratégias de mercado

#### 📊 Simulador de Negócios

**Como usar:**

1. Na mesma tela, role até **Simulador**
2. Ajuste os parâmetros:
   - Taxa de inadimplência
   - Taxa de crescimento
   - Ticket médio
   - Número de clientes
3. Clique em **Simular**
4. Veja projeções para 12 meses

**Cenários Simulados:**

**Cenário Otimista:**
- Crescimento acelerado
- Baixa inadimplência
- Melhor caso

**Cenário Base:**
- Crescimento moderado
- Inadimplência controlada
- Mais provável

**Cenário Pessimista:**
- Crescimento lento
- Inadimplência alta
- Pior caso

**Use para:**
- Planejamento anual
- Avaliar impacto de mudanças
- Tomar decisões informadas
- Apresentar para investidores

#### 🔍 Pesquisa de Mercado Autônoma

**Funcionalidades especiais:**

A IA pode pesquisar na internet em tempo real:

**Exemplos:**
```
"Pesquise as melhores práticas de cobrança no varejo"

"Quais são as tendências de crédito para 2026?"

"Compare minha inadimplência com a média do setor"

"Encontre estratégias de negociação de dívidas"
```

**Resultado:**
- IA pesquisa sites confiáveis
- Analisa informações
- Traz resumo personalizado
- Aplica ao seu contexto

### Casos de Uso

**Decisão Estratégica:**
- "Devo continuar oferecendo 12 parcelas?"
- IA analisa seu histórico
- Compara com mercado
- Dá recomendação específica

**Resolução de Problema:**
- "Como recuperar cliente inadimplente há 60 dias?"
- IA sugere abordagens
- Baseadas em seu histórico
- E melhores práticas de mercado

**Planejamento:**
- "Como devo planejar o fim de ano?"
- IA analisa sazonalidade
- Sugere estratégias
- Projeta resultados

---

## 💬 Mensagens

### Para que serve?

Central de comunicação com clientes via WhatsApp.

### Funcionalidades

#### 📱 Envio Manual

**Como enviar mensagem:**

1. Acesse **Mensagens**
2. Selecione o cliente
3. Escolha tipo de mensagem:
   - Lembrete de pagamento
   - Cobrança de atraso
   - Confirmação de pagamento
   - Mensagem personalizada
4. Customize texto (opcional)
5. Clique em **Enviar**

#### 🤖 Envios Automáticos

**Configurações disponíveis:**

**Lembretes de Vencimento:**
- Enviar X dias antes do vencimento
- Configurável por cliente ou geral
- Ativar/desativar

**Avisos de Atraso:**
- Enviar X dias após vencimento
- Escalonamento (1 dia, 3 dias, 7 dias)
- Mensagem personalizada por tempo de atraso

**Confirmações:**
- Confirmação de venda realizada
- Confirmação de pagamento recebido
- Envio automático de carnê

#### 📋 Histórico de Mensagens

Visualize todas as mensagens enviadas:
- Cliente destinatário
- Tipo de mensagem
- Data e hora de envio
- Status (Enviada, Entregue, Lida)
- Resposta do cliente (se houver)

#### 📝 Templates de Mensagem

**Templates Pré-Configurados:**

**Lembrete Amigável:**
```
Olá [NOME]! 😊

Lembramos que sua parcela de R$ [VALOR]
vence em [DATA].

Obrigado pela preferência!
[SUA LOJA]
```

**Cobrança Profissional:**
```
Prezado(a) [NOME],

Identificamos que sua parcela #[NUMERO]
no valor de R$ [VALOR] está em atraso
desde [DATA].

Por favor, regularize o quanto antes.
Estamos à disposição para negociar.

[SUA LOJA] - [TELEFONE]
```

**Customizar Templates:**
1. Vá em Configurações
2. Aba "Mensagens"
3. Edite templates
4. Salve alterações

### Casos de Uso

**Cobrança Preventiva:**
- Todo dia 28 do mês
- Envie lembrete para vencimentos do dia 5
- Taxa de inadimplência reduz significativamente

**Cobrança Reativa:**
- Cliente atrasou
- Envie mensagem profissional
- Ofereça negociação

**Relacionamento:**
- Agradeça pagamento em dia
- Parabenize aniversariantes
- Avise sobre promoções

---

## 📦 Produtos

### Para que serve?

Cadastro de produtos/serviços para facilitar vendas e controle de estoque (opcional).

### Funcionalidades

#### ➕ Cadastro de Produtos

**Como cadastrar:**

1. Acesse **Produtos**
2. Clique em **Novo Produto**
3. Preencha:
   - Nome do produto
   - Descrição
   - Preço à vista
   - Preço a prazo (opcional)
   - Categoria
   - SKU/Código
   - Estoque (se controlar)
4. Clique em **Salvar**

#### 🛒 Uso em Vendas

**Venda Rápida:**
1. Na tela de nova venda
2. Em vez de digitar descrição
3. Selecione produto cadastrado
4. Valor é preenchido automaticamente
5. Ajuste se necessário

#### 📊 Relatórios de Produtos

**Análises disponíveis:**
- Produtos mais vendidos
- Produtos com maior inadimplência
- Ticket médio por produto
- Margem de lucro

### Casos de Uso

**Loja de Roupas:**
- Cadastre: Calça Jeans, Camisa Polo, Tênis
- Na venda, selecione da lista
- Agiliza atendimento

**Prestador de Serviços:**
- Cadastre: Pacote Básico, Premium, VIP
- Preços pré-definidos
- Venda padronizada

---

## 📊 Relatórios

### Para que serve?

Geração de relatórios completos para análise e tomada de decisão.

### Tipos de Relatórios

#### 📈 Relatório de Vendas

**Informações:**
- Total de vendas no período
- Vendas por cliente
- Vendas por produto
- Ticket médio
- Comparativo com períodos anteriores

**Filtros:**
- Período (data início/fim)
- Cliente específico
- Produto específico
- Status da venda

**Exportar:**
- PDF para impressão
- Excel para análise

#### 💰 Relatório Financeiro

**Informações:**
- Recebimentos do período
- Inadimplência detalhada
- Fluxo de caixa
- Contas a receber
- Projeções

**Gráficos:**
- Evolução de recebimentos
- Inadimplência ao longo do tempo
- Comparativo mensal

#### 👥 Relatório de Clientes

**Informações:**
- Lista de clientes
- Score de cada cliente
- Total comprado por cliente
- Taxa de adimplência
- Clientes de risco

**Segmentações:**
- Por score (alto, médio, baixo risco)
- Por ticket médio
- Por frequência de compra
- Por inadimplência

#### 📉 Relatório de Inadimplência

**Informações detalhadas:**
- Taxa de inadimplência geral
- Inadimplência por cliente
- Inadimplência por produto
- Inadimplência por prazo de parcelamento
- Dias médios de atraso

**Aging (Antiguidade da Dívida):**
- 0-30 dias: R$ X
- 31-60 dias: R$ Y
- 61-90 dias: R$ Z
- +90 dias: R$ W

**Ações Sugeridas:**
- Priorização de cobrança
- Clientes para negociação
- Clientes para ação judicial

### Como Gerar Relatórios

1. Acesse **Relatórios**
2. Selecione o tipo de relatório
3. Configure filtros e parâmetros
4. Clique em **Gerar**
5. Visualize na tela
6. Exporte em PDF ou Excel

### Casos de Uso

**Reunião Mensal:**
- Gere relatório de vendas
- Compare com meta
- Analise desvios
- Planeje mês seguinte

**Análise de Crédito:**
- Relatório de inadimplência
- Identifique padrões
- Ajuste política de crédito
- Reduza risco

**Apresentação para Sócios:**
- Relatórios visuais
- Gráficos de evolução
- Métricas principais
- Projeções futuras

---

## ⚙️ Configurações

### Para que serve?

Personalização do sistema e configurações gerais.

### Abas de Configuração

#### 🏪 Dados da Loja

**Configurações:**
- Nome da loja
- CNPJ
- Endereço completo
- Telefone
- Email
- Logo da loja (upload)

**Usado em:**
- Carnês impressos
- Recibos
- Emails automáticos
- Portal do cliente

#### 💳 Configurações de Pagamento

**Formas de pagamento aceitas:**
- [ ] PIX
- [ ] Dinheiro
- [ ] Cartão de Débito
- [ ] Cartão de Crédito
- [ ] Transferência

**Configuração PIX:**
- Chave PIX (CPF/CNPJ/Email/Telefone)
- Banco
- Titular da conta
- Gerar QR Code automático

#### 📱 Integração WhatsApp

**Configurar:**
1. Token de API do WhatsApp Business
2. Número de telefone verificado
3. Teste de conexão
4. Ativar notificações

**Recursos:**
- Envio automático de mensagens
- Confirmações de pagamento
- Lembretes de vencimento
- Cobranças

#### 🔔 Preferências de Notificação

**Configurar quando notificar:**

**Para Clientes:**
- Dias antes do vencimento (padrão: 2 dias)
- Dias após atraso (padrão: 1, 3, 7 dias)
- Confirmação de pagamento: Sim/Não
- Venda realizada: Sim/Não

**Para Você:**
- Notificação de novo pagamento
- Alerta de inadimplência crescente
- Resumo diário via email
- Relatório semanal

#### 👤 Dados do Usuário

**Gerenciar:**
- Nome de exibição
- Email
- Alterar senha
- Foto de perfil
- Preferências de interface

#### 🔐 Segurança

**Opções:**
- Ativar autenticação de 2 fatores
- Histórico de acessos
- Sessões ativas
- Backup de dados

### Casos de Uso

**Configuração Inicial:**
1. Ao criar conta, configure dados da loja
2. Configure PIX
3. Integre WhatsApp
4. Configure notificações
5. Comece a usar

**Mudança de Telefone:**
1. Vá em Configurações
2. Atualize número WhatsApp
3. Teste integração
4. Salve

---

## 🛠️ Ferramentas Administrativas

### Para que serve?

Ferramentas avançadas para gestão e manutenção do sistema.

### Funcionalidades

#### 🗄️ Backup de Dados

**Realizar Backup:**
1. Acesse **Admin Tools**
2. Clique em **Gerar Backup**
3. Sistema gera arquivo com todos os dados
4. Baixe o arquivo
5. Guarde em local seguro

**Restaurar Backup:**
1. Clique em **Restaurar Backup**
2. Faça upload do arquivo
3. Confirme restauração
4. Sistema importa todos os dados

**Importante:**
- Faça backups semanalmente
- Guarde múltiplas cópias
- Teste restauração periodicamente

#### 🧹 Limpeza de Dados

**Opções:**
- Excluir clientes inativos (sem compra há X meses)
- Limpar histórico antigo de mensagens
- Arquivar vendas antigas
- Remover dados de teste

**Cuidado:**
- Ação irreversível
- Confirme antes de executar
- Faça backup antes

#### 📊 Logs do Sistema

**Visualizar:**
- Todas as ações realizadas
- Usuário responsável
- Data e hora
- Detalhes da operação

**Útil para:**
- Auditoria
- Rastreamento de problemas
- Análise de uso
- Segurança

#### 🔧 Manutenção

**Ferramentas:**
- Recalcular todos os scores
- Reprocessar parcelas atrasadas
- Corrigir inconsistências
- Otimizar banco de dados

### Casos de Uso

**Rotina Semanal:**
- Gere backup completo
- Verifique logs de erros
- Execute limpeza se necessário

**Auditoria Mensal:**
- Revise logs do mês
- Verifique acessos
- Valide consistência dos dados

---

## 🏠 Portal do Cliente

### Para que serve?

Interface dedicada para seus clientes acompanharem suas próprias compras e parcelas.

### Acesso do Cliente

**Como o cliente acessa:**

1. Cliente acessa: `seu-dominio.com/customer/login`
2. Insere CPF (somente números)
3. Insere senha (4 primeiros dígitos do CPF)
4. Clica em **Entrar**

**Primeira senha:**
- Senha inicial: 4 primeiros dígitos do CPF
- Ex: CPF 123.456.789-00 → Senha: 1234
- Cliente pode alterar depois

### Funcionalidades para o Cliente

#### 📊 Dashboard do Cliente

**Visualização:**
- Valor total devido
- Próximo vencimento
- Parcelas em atraso
- Histórico de compras

#### 🛍️ Minhas Compras

**Lista de compras:**
- Data da compra
- Descrição
- Valor total
- Número de parcelas
- Status

**Detalhes de cada compra:**
- Todas as parcelas
- Quais foram pagas
- Quais estão pendentes
- Datas de vencimento

#### 💰 Minhas Parcelas

**Filtros:**
- Todas
- Pendentes
- Pagas
- Atrasadas

**Informações por parcela:**
- Número da parcela
- Valor
- Data de vencimento
- Status
- Opção de pagamento

#### 💳 Pagar Parcela

**Como o cliente paga:**

1. Seleciona parcela a pagar
2. Clica em **Pagar**
3. Escolhe forma de pagamento:
   - **PIX:** Sistema gera QR Code
   - **Presencial:** Cliente vai até a loja
4. Se PIX:
   - QR Code aparece na tela
   - Cliente escaneia e paga
   - Pagamento confirmado automaticamente
5. Se presencial:
   - Sistema avisa para pagar na loja
   - Você registra o pagamento manualmente

#### 🤝 Minhas Negociações

**Cliente vê:**
- Negociações ativas
- Condições acordadas
- Valor total negociado
- Parcelas da negociação
- Status de cada parcela

#### 👤 Meu Perfil

**Cliente pode:**
- Ver seus dados cadastrais
- Atualizar telefone
- Atualizar email
- Alterar senha
- Ver score de crédito

#### 💬 Chat com a Loja

**Recurso de comunicação:**
- Cliente envia mensagem
- Você recebe notificação
- Responde pelo sistema ou WhatsApp
- Histórico de conversas

### Configuração do Portal

**Como ativar para um cliente:**

1. O portal é ativado automaticamente ao cadastrar cliente com email
2. Cliente usa CPF + 4 primeiros dígitos como senha inicial
3. Cliente pode acessar imediatamente

**Customização:**

1. Vá em **Configurações**
2. Aba **Portal do Cliente**
3. Configure:
   - Permitir pagamento por PIX
   - Permitir abertura de negociação
   - Mostrar score de crédito
   - Cores do portal (branding)
4. Salve alterações

### Benefícios

**Para você:**
- Reduz atendimento manual
- Cliente consulta sozinho
- Menos ligações
- Mais pagamentos automáticos

**Para o cliente:**
- Transparência total
- Acesso 24/7
- Paga quando quiser
- Controle das próprias finanças

---

## 💎 Gestão de Assinatura

### Para que serve?

Gerenciar sua assinatura do CrediFlow e acessar recursos premium.

### Planos Disponíveis

#### 🆓 Plano Gratuito

**Recursos:**
- Até 50 clientes
- Até 100 vendas/mês
- Funcionalidades básicas
- Suporte por email

**Ideal para:**
- Negócios iniciantes
- Testar o sistema
- Operação pequena

#### 💼 Plano Profissional

**Valor:** R$ 49,90/mês

**Recursos:**
- Clientes ilimitados
- Vendas ilimitadas
- Inteligência de negócios
- Análise de crédito com IA
- Integração WhatsApp
- Portal do cliente
- Relatórios avançados
- Suporte prioritário

**Ideal para:**
- Negócios em crescimento
- Operação média/grande
- Necessita análises avançadas

#### 🚀 Plano Enterprise

**Valor:** Sob consulta

**Recursos:**
- Tudo do Profissional
- Inteligência estratégica
- Pesquisa de mercado com IA
- Simulador de negócios
- Integração com ERP
- API dedicada
- Suporte 24/7
- Treinamento da equipe
- Customizações

**Ideal para:**
- Grandes operações
- Múltiplas lojas
- Necessidades específicas

### Como Gerenciar Assinatura

**Upgrade de Plano:**

1. Acesse **Assinatura** no menu
2. Veja plano atual
3. Clique em **Fazer Upgrade**
4. Selecione novo plano
5. Preencha dados de pagamento
6. Confirme
7. Acesso liberado imediatamente

**Pagamento:**
- Aceita cartão de crédito
- PIX (desconto de 10%)
- Boleto
- Renovação automática

**Cancelamento:**

1. Acesse **Assinatura**
2. Clique em **Cancelar Assinatura**
3. Confirme cancelamento
4. Sistema continua até fim do período pago
5. Depois downgrade para Gratuito

**Histórico de Pagamentos:**
- Veja todas as faturas
- Baixe recibos
- Atualize forma de pagamento

---

## 🆘 Suporte e Ajuda

### Como Obter Ajuda

#### 📚 Central de Ajuda

**Recursos disponíveis:**
- Tutoriais em vídeo
- Artigos do blog
- Perguntas frequentes (FAQ)
- Guias de uso

**Acesso:**
- Dentro do sistema: ícone de "?" no canto superior
- Site: www.crediflow.com/ajuda

#### 💬 Suporte Direto

**Plano Gratuito:**
- Email: suporte@crediflow.com
- Resposta em até 48h úteis

**Plano Profissional:**
- Email: suporte@crediflow.com
- WhatsApp: (XX) XXXXX-XXXX
- Resposta em até 12h úteis

**Plano Enterprise:**
- Email dedicado
- WhatsApp prioritário
- Telefone
- Resposta em até 2h
- Suporte 24/7

#### 🐛 Reportar Problema

**Como reportar:**

1. Clique em **Suporte** no menu
2. Clique em **Reportar Problema**
3. Preencha:
   - Título do problema
   - Descrição detalhada
   - Passos para reproduzir
   - Anexe prints se possível
4. Envie
5. Receba número de protocolo
6. Acompanhe resolução

#### 💡 Sugerir Melhoria

**Sua opinião importa:**

1. Acesse **Suporte**
2. Clique em **Sugerir Melhoria**
3. Descreva sua sugestão
4. Envie
5. Equipe avalia
6. Você é notificado se implementado

---

## 📱 Atalhos do Teclado

Para agilizar seu trabalho, use atalhos:

- `Ctrl + K` - Busca rápida
- `Ctrl + N` - Nova venda
- `Ctrl + C` - Novo cliente
- `Ctrl + P` - Registrar pagamento
- `Ctrl + R` - Atualizar dados
- `Ctrl + /` - Abrir ajuda
- `Esc` - Fechar modal
- `Enter` - Confirmar ação

---

## 🔐 Segurança e Privacidade

### Seus Dados Estão Seguros

**Medidas de Segurança:**

- ✅ Criptografia SSL/TLS
- ✅ Backup automático diário
- ✅ Autenticação segura
- ✅ Logs de auditoria
- ✅ Conformidade com LGPD
- ✅ Servidores protegidos
- ✅ Monitoramento 24/7

**LGPD:**
- Seus dados não são compartilhados
- Clientes podem solicitar exclusão
- Transparência total sobre uso dos dados
- Você é o proprietário dos dados

---

## 🎓 Melhores Práticas

### Para Máximo Aproveitamento

**Diariamente:**
- [ ] Abra o Dashboard e veja métricas
- [ ] Registre pagamentos recebidos
- [ ] Envie lembretes de vencimento
- [ ] Responda mensagens de clientes

**Semanalmente:**
- [ ] Analise insights de BI
- [ ] Execute recomendações da IA
- [ ] Faça cobrança de atrasados
- [ ] Revise clientes de alto risco
- [ ] Gere backup dos dados

**Mensalmente:**
- [ ] Gere relatório financeiro completo
- [ ] Compare com mês anterior
- [ ] Ajuste política de crédito se necessário
- [ ] Revise configurações
- [ ] Planeje próximo mês

**Anualmente:**
- [ ] Faça análise completa do ano
- [ ] Defina metas para próximo ano
- [ ] Revise e atualize templates
- [ ] Avalie upgrade de plano se cresceu

---

## 📞 Contato

**Dúvidas sobre este manual?**

📧 Email: suporte@crediflow.com
💬 WhatsApp: (XX) XXXXX-XXXX
🌐 Site: www.crediflow.com
📱 Instagram: @crediflow

---

**Manual do Usuário CrediFlow v2.0**
*Desenvolvido para você gerenciar seu negócio com inteligência e eficiência.*

© 2026 CrediFlow. Todos os direitos reservados.
