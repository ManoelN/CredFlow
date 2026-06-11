/*
  # Sistema de Gestão de Assinaturas e Planos

  ## Descrição
  Sistema completo de assinaturas com controle de recursos, faturamento recorrente,
  upgrade/downgrade de planos e período de teste gratuito.

  ## 1. Novas Tabelas
  
  ### subscription_plans
  - `id` (text, primary key) - Identificador do plano (free, basic, professional, enterprise)
  - `name` (text) - Nome do plano
  - `description` (text) - Descrição do plano
  - `monthly_price` (decimal) - Preço mensal
  - `annual_price` (decimal) - Preço anual
  - `trial_days` (integer) - Dias de teste grátis
  - `features` (jsonb) - Recursos e limites do plano
  - `active` (boolean) - Se o plano está disponível
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### subscriptions
  - `id` (uuid, primary key)
  - `store_id` (uuid, foreign key) - Loja associada
  - `plan_id` (text, foreign key) - Plano contratado
  - `status` (text) - Status: active, trialing, cancelled, expired, past_due
  - `billing_period` (text) - Período: monthly, annual
  - `current_period_start` (timestamptz) - Início do período atual
  - `current_period_end` (timestamptz) - Fim do período atual
  - `trial_start` (timestamptz) - Início do trial
  - `trial_end` (timestamptz) - Fim do trial
  - `cancelled_at` (timestamptz) - Data de cancelamento
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### invoices
  - `id` (uuid, primary key)
  - `subscription_id` (uuid, foreign key)
  - `store_id` (uuid, foreign key)
  - `amount` (decimal) - Valor da fatura
  - `status` (text) - Status: pending, paid, failed, cancelled
  - `due_date` (date) - Data de vencimento
  - `paid_at` (timestamptz) - Data de pagamento
  - `payment_method` (text) - Método de pagamento usado
  - `invoice_number` (text) - Número da fatura
  - `notes` (text) - Observações
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### subscription_usage
  - `id` (uuid, primary key)
  - `subscription_id` (uuid, foreign key)
  - `store_id` (uuid, foreign key)
  - `metric` (text) - Métrica: customers_count, users_count, sales_count
  - `value` (integer) - Valor atual
  - `limit_value` (integer) - Limite do plano (null = ilimitado)
  - `period_start` (timestamptz)
  - `period_end` (timestamptz)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## 2. Segurança
  - RLS habilitado em todas as tabelas
  - Políticas restritivas baseadas em autenticação e propriedade
  - Apenas stores podem ver suas próprias assinaturas

  ## 3. Recursos Importantes
  - Plano FREE (grátis) com recursos limitados
  - Período de teste de 14 dias para planos pagos
  - Controle de limites por plano
  - Faturamento automático
  - Sistema de upgrade/downgrade
*/

-- Criar tabela de planos de assinatura
CREATE TABLE IF NOT EXISTS subscription_plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text,
  monthly_price decimal(10,2) NOT NULL DEFAULT 0,
  annual_price decimal(10,2) NOT NULL DEFAULT 0,
  trial_days integer NOT NULL DEFAULT 0,
  features jsonb NOT NULL DEFAULT '{}',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de assinaturas
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  plan_id text NOT NULL REFERENCES subscription_plans(id),
  status text NOT NULL DEFAULT 'trialing' CHECK (status IN ('active', 'trialing', 'cancelled', 'expired', 'past_due')),
  billing_period text NOT NULL DEFAULT 'monthly' CHECK (billing_period IN ('monthly', 'annual')),
  current_period_start timestamptz NOT NULL DEFAULT now(),
  current_period_end timestamptz NOT NULL,
  trial_start timestamptz,
  trial_end timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(store_id)
);

-- Criar tabela de faturas
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  amount decimal(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled')),
  due_date date NOT NULL,
  paid_at timestamptz,
  payment_method text,
  invoice_number text UNIQUE,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de uso de recursos
CREATE TABLE IF NOT EXISTS subscription_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  metric text NOT NULL CHECK (metric IN ('customers_count', 'users_count', 'sales_count')),
  value integer NOT NULL DEFAULT 0,
  limit_value integer,
  period_start timestamptz NOT NULL DEFAULT now(),
  period_end timestamptz NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(subscription_id, metric, period_start)
);

-- Inserir planos padrão
INSERT INTO subscription_plans (id, name, description, monthly_price, annual_price, trial_days, features, active)
VALUES 
  (
    'free',
    'Gratuito',
    'Ideal para testar a plataforma',
    0,
    0,
    0,
    '{
      "max_customers": 10,
      "max_users": 1,
      "features": {
        "sales_management": true,
        "installments_control": true,
        "digital_booklets": true,
        "basic_reports": true,
        "email_support": true,
        "credit_analysis": false,
        "whatsapp_automation": false,
        "ai_advisor": false,
        "customer_portal": false,
        "api_access": false,
        "multiple_stores": false
      }
    }',
    true
  ),
  (
    'basic',
    'Inicial',
    'Ideal para começar seu negócio',
    97,
    77,
    14,
    '{
      "max_customers": 100,
      "max_users": 1,
      "features": {
        "sales_management": true,
        "installments_control": true,
        "digital_booklets": true,
        "basic_reports": true,
        "email_support": true,
        "credit_analysis": false,
        "whatsapp_automation": false,
        "ai_advisor": false,
        "customer_portal": false,
        "api_access": false,
        "multiple_stores": false
      }
    }',
    true
  ),
  (
    'professional',
    'Profissional',
    'Para lojas em crescimento',
    297,
    237,
    14,
    '{
      "max_customers": 500,
      "max_users": 5,
      "features": {
        "sales_management": true,
        "installments_control": true,
        "digital_booklets": true,
        "basic_reports": true,
        "advanced_reports": true,
        "email_support": true,
        "priority_support": true,
        "credit_analysis": true,
        "whatsapp_automation": true,
        "ai_advisor": "basic",
        "customer_portal": true,
        "api_access": false,
        "multiple_stores": false
      }
    }',
    true
  ),
  (
    'enterprise',
    'Empresarial',
    'Solução completa para sua empresa',
    597,
    477,
    14,
    '{
      "max_customers": null,
      "max_users": null,
      "features": {
        "sales_management": true,
        "installments_control": true,
        "digital_booklets": true,
        "basic_reports": true,
        "advanced_reports": true,
        "custom_reports": true,
        "email_support": true,
        "priority_support": true,
        "dedicated_support": true,
        "credit_analysis": true,
        "whatsapp_automation": true,
        "ai_advisor": "complete",
        "customer_portal": true,
        "api_access": true,
        "multiple_stores": true,
        "payment_gateway_integration": true,
        "custom_onboarding": true,
        "account_manager": true,
        "sla_guaranteed": true
      }
    }',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_subscriptions_store_id ON subscriptions(store_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_id ON subscriptions(plan_id);
CREATE INDEX IF NOT EXISTS idx_invoices_subscription_id ON invoices(subscription_id);
CREATE INDEX IF NOT EXISTS idx_invoices_store_id ON invoices(store_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_subscription_usage_subscription_id ON subscription_usage(subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscription_usage_store_id ON subscription_usage(store_id);

-- Habilitar RLS
ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_usage ENABLE ROW LEVEL SECURITY;

-- Políticas para subscription_plans (todos podem ver os planos disponíveis)
CREATE POLICY "Anyone can view active plans"
  ON subscription_plans FOR SELECT
  USING (active = true);

-- Políticas para subscriptions
CREATE POLICY "Store owners can view own subscription"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = subscriptions.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update own subscription"
  ON subscriptions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = subscriptions.store_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = subscriptions.store_id
      AND stores.owner_id = auth.uid()
    )
  );

-- Políticas para invoices
CREATE POLICY "Store owners can view own invoices"
  ON invoices FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = invoices.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update own invoices"
  ON invoices FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = invoices.store_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = invoices.store_id
      AND stores.owner_id = auth.uid()
    )
  );

-- Políticas para subscription_usage
CREATE POLICY "Store owners can view own usage"
  ON subscription_usage FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = subscription_usage.store_id
      AND stores.owner_id = auth.uid()
    )
  );

-- Função para atualizar updated_at
CREATE OR REPLACE FUNCTION update_subscription_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para updated_at
DROP TRIGGER IF EXISTS update_subscription_plans_updated_at ON subscription_plans;
CREATE TRIGGER update_subscription_plans_updated_at
  BEFORE UPDATE ON subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_subscription_updated_at();

DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;
CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_subscription_updated_at();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION update_subscription_updated_at();

DROP TRIGGER IF EXISTS update_subscription_usage_updated_at ON subscription_usage;
CREATE TRIGGER update_subscription_usage_updated_at
  BEFORE UPDATE ON subscription_usage
  FOR EACH ROW
  EXECUTE FUNCTION update_subscription_updated_at();

-- Função para verificar se store pode criar mais clientes
CREATE OR REPLACE FUNCTION can_create_customer(p_store_id uuid)
RETURNS boolean AS $$
DECLARE
  v_current_count integer;
  v_limit integer;
BEGIN
  SELECT 
    COUNT(*),
    (sp.features->>'max_customers')::integer
  INTO v_current_count, v_limit
  FROM customers c
  JOIN subscriptions s ON s.store_id = c.store_id
  JOIN subscription_plans sp ON sp.id = s.plan_id
  WHERE c.store_id = p_store_id
    AND s.status IN ('active', 'trialing')
  GROUP BY sp.features;
  
  IF v_limit IS NULL THEN
    RETURN true;
  END IF;
  
  RETURN v_current_count < v_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para obter features do plano da store
CREATE OR REPLACE FUNCTION get_store_plan_features(p_store_id uuid)
RETURNS jsonb AS $$
DECLARE
  v_features jsonb;
BEGIN
  SELECT sp.features
  INTO v_features
  FROM subscriptions s
  JOIN subscription_plans sp ON sp.id = s.plan_id
  WHERE s.store_id = p_store_id
    AND s.status IN ('active', 'trialing')
  LIMIT 1;
  
  RETURN COALESCE(v_features, '{}'::jsonb);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar assinatura FREE para todas as stores existentes que não têm assinatura
INSERT INTO subscriptions (store_id, plan_id, status, billing_period, current_period_start, current_period_end)
SELECT 
  s.id,
  'free',
  'active',
  'monthly',
  now(),
  now() + interval '1 year'
FROM stores s
WHERE NOT EXISTS (
  SELECT 1 FROM subscriptions sub WHERE sub.store_id = s.id
)
ON CONFLICT (store_id) DO NOTHING;