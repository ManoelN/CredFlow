/*
  # Sistema de Inteligência Estratégica "God Mode"

  ## Descrição
  Sistema autônomo de análise estratégica que monitora constantemente o negócio,
  analisa mercado em tempo real, busca tendências na internet e fornece insights preditivos.

  ## Novas Tabelas

  ### `market_intelligence`
  - Análises de mercado e tendências coletadas automaticamente
  
  ### `strategic_recommendations`
  - Recomendações estratégicas baseadas em dados reais
  
  ### `market_alerts`
  - Alertas automáticos sobre oportunidades e ameaças
  
  ### `intelligence_settings`
  - Configurações do agente autônomo por loja
  
  ### `agent_activity_log`
  - Log de todas as atividades do agente

  ## Segurança
  - RLS habilitado em todas as tabelas
  - Apenas proprietários da loja podem acessar
*/

-- Tabela de inteligência de mercado
CREATE TABLE IF NOT EXISTS market_intelligence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  analysis_type text NOT NULL CHECK (analysis_type IN ('market_trend', 'competitor', 'economic', 'customer_behavior')),
  source text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  full_analysis jsonb NOT NULL DEFAULT '{}'::jsonb,
  confidence_score numeric(5,2) CHECK (confidence_score >= 0 AND confidence_score <= 100),
  impact_level text CHECK (impact_level IN ('low', 'medium', 'high', 'critical')),
  url_sources text[] DEFAULT '{}',
  analyzed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE market_intelligence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view intelligence"
  ON market_intelligence FOR SELECT
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "System can insert intelligence"
  ON market_intelligence FOR INSERT
  TO authenticated
  WITH CHECK (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Tabela de recomendações estratégicas
CREATE TABLE IF NOT EXISTS strategic_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('pricing', 'inventory', 'marketing', 'expansion', 'risk_management', 'operations', 'finance')),
  priority text NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  title text NOT NULL,
  description text NOT NULL,
  expected_impact text NOT NULL,
  action_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  metrics jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'dismissed')),
  implemented_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE strategic_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view recommendations"
  ON strategic_recommendations FOR SELECT
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "Store owners can update recommendations"
  ON strategic_recommendations FOR UPDATE
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "System can insert recommendations"
  ON strategic_recommendations FOR INSERT
  TO authenticated
  WITH CHECK (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Tabela de alertas de mercado
CREATE TABLE IF NOT EXISTS market_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  alert_type text NOT NULL CHECK (alert_type IN ('opportunity', 'threat', 'anomaly', 'milestone')),
  severity text NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  title text NOT NULL,
  message text NOT NULL,
  data jsonb DEFAULT '{}'::jsonb,
  action_required boolean DEFAULT false,
  read_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE market_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view alerts"
  ON market_alerts FOR SELECT
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "Store owners can update alerts"
  ON market_alerts FOR UPDATE
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

CREATE POLICY "System can insert alerts"
  ON market_alerts FOR INSERT
  TO authenticated
  WITH CHECK (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Tabela de configurações de inteligência
CREATE TABLE IF NOT EXISTS intelligence_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL UNIQUE REFERENCES stores(id) ON DELETE CASCADE,
  industry_sector text,
  target_market text,
  competitors text[] DEFAULT '{}',
  monitoring_keywords text[] DEFAULT '{}',
  analysis_frequency text DEFAULT 'daily' CHECK (analysis_frequency IN ('hourly', 'daily', 'weekly')),
  auto_recommendations boolean DEFAULT true,
  alert_preferences jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE intelligence_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can manage settings"
  ON intelligence_settings FOR ALL
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Tabela de log de atividades do agente
CREATE TABLE IF NOT EXISTS agent_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (activity_type IN ('market_scan', 'analysis', 'recommendation', 'prediction', 'alert')),
  description text NOT NULL,
  data_collected jsonb DEFAULT '{}'::jsonb,
  processing_time_ms integer,
  status text NOT NULL CHECK (status IN ('success', 'failed', 'partial')),
  error_message text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view activity log"
  ON agent_activity_log FOR SELECT
  TO authenticated
  USING (store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid()));

-- Criar índices
CREATE INDEX idx_market_intelligence_store ON market_intelligence(store_id, analyzed_at DESC);
CREATE INDEX idx_strategic_recommendations_store ON strategic_recommendations(store_id, priority);
CREATE INDEX idx_market_alerts_store_unread ON market_alerts(store_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_agent_activity_log_store ON agent_activity_log(store_id, created_at DESC);
