/*
  # Sistema de Decisão Financeira baseado em Modelagem Física

  ## 1. Nova Tabela: business_metrics
  Armazena métricas diárias do negócio (vendas, custos, perdas, caixa)
  
  Colunas:
  - `id` (uuid, primary key)
  - `store_id` (uuid, foreign key)
  - `date` (date) - data do registro
  - `cash_balance` (numeric) - saldo em caixa
  - `daily_sales` (numeric) - vendas do dia
  - `daily_costs` (numeric) - custos do dia
  - `daily_losses` (numeric) - perdas/desperdícios do dia
  - `fixed_costs_monthly` (numeric) - custos fixos mensais
  - `inventory_value` (numeric) - valor do estoque
  - `created_at` (timestamp)
  
  ## 2. Nova Tabela: business_predictions
  Armazena previsões do sistema
  
  Colunas:
  - `id` (uuid, primary key)
  - `store_id` (uuid, foreign key)
  - `prediction_date` (date) - data da previsão
  - `predicted_cash` (numeric) - caixa previsto
  - `system_state` (text) - estado: stable, warning, unstable
  - `days_until_collapse` (integer) - dias até colapso (null se estável)
  - `created_at` (timestamp)
  
  ## 3. Nova Tabela: business_simulations
  Armazena simulações "E se..."
  
  Colunas:
  - `id` (uuid, primary key)
  - `store_id` (uuid, foreign key)
  - `simulation_name` (text)
  - `price_change_percent` (numeric) - mudança no preço
  - `cost_change_percent` (numeric) - mudança nos custos
  - `loss_change_percent` (numeric) - mudança nas perdas
  - `predicted_outcome` (jsonb) - resultado da simulação
  - `created_at` (timestamp)
  
  ## 4. Nova Tabela: business_recommendations
  Armazena recomendações automáticas
  
  Colunas:
  - `id` (uuid, primary key)
  - `store_id` (uuid, foreign key)
  - `recommendation_type` (text) - tipo: reduce_losses, reduce_costs, increase_sales
  - `priority` (text) - high, medium, low
  - `message` (text) - mensagem da recomendação
  - `impact_estimate` (numeric) - impacto estimado em R$
  - `is_active` (boolean)
  - `created_at` (timestamp)
  
  ## Security
  - Enable RLS em todas as tabelas
  - Políticas para proprietários de loja
*/

-- Criar tabela de métricas de negócio
CREATE TABLE IF NOT EXISTS business_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL,
  cash_balance numeric(10, 2) NOT NULL DEFAULT 0,
  daily_sales numeric(10, 2) NOT NULL DEFAULT 0,
  daily_costs numeric(10, 2) NOT NULL DEFAULT 0,
  daily_losses numeric(10, 2) NOT NULL DEFAULT 0,
  fixed_costs_monthly numeric(10, 2) NOT NULL DEFAULT 0,
  inventory_value numeric(10, 2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE(store_id, date)
);

-- Criar tabela de previsões
CREATE TABLE IF NOT EXISTS business_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  prediction_date date NOT NULL,
  predicted_cash numeric(10, 2) NOT NULL,
  system_state text NOT NULL CHECK (system_state IN ('stable', 'warning', 'unstable')),
  days_until_collapse integer,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de simulações
CREATE TABLE IF NOT EXISTS business_simulations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  simulation_name text NOT NULL,
  price_change_percent numeric(5, 2) DEFAULT 0,
  cost_change_percent numeric(5, 2) DEFAULT 0,
  loss_change_percent numeric(5, 2) DEFAULT 0,
  predicted_outcome jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Criar tabela de recomendações
CREATE TABLE IF NOT EXISTS business_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  recommendation_type text NOT NULL CHECK (recommendation_type IN ('reduce_losses', 'reduce_costs', 'increase_sales', 'structural_alert')),
  priority text NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  message text NOT NULL,
  impact_estimate numeric(10, 2),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_business_metrics_store_date ON business_metrics(store_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_business_predictions_store ON business_predictions(store_id, prediction_date DESC);
CREATE INDEX IF NOT EXISTS idx_business_simulations_store ON business_simulations(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_business_recommendations_store ON business_recommendations(store_id, is_active, priority);

-- Enable RLS
ALTER TABLE business_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_simulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_recommendations ENABLE ROW LEVEL SECURITY;

-- Políticas para business_metrics
CREATE POLICY "Store owners can view their metrics"
  ON business_metrics FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their metrics"
  ON business_metrics FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their metrics"
  ON business_metrics FOR UPDATE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  )
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Políticas para business_predictions
CREATE POLICY "Store owners can view their predictions"
  ON business_predictions FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their predictions"
  ON business_predictions FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Políticas para business_simulations
CREATE POLICY "Store owners can view their simulations"
  ON business_simulations FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their simulations"
  ON business_simulations FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can delete their simulations"
  ON business_simulations FOR DELETE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Políticas para business_recommendations
CREATE POLICY "Store owners can view their recommendations"
  ON business_recommendations FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their recommendations"
  ON business_recommendations FOR UPDATE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  )
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their recommendations"
  ON business_recommendations FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );