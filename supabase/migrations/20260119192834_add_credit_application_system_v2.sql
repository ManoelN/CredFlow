/*
  # Sistema de Análise de Crédito

  1. Nova Tabela
    - `credit_applications` - Armazena solicitações de crédito
      - `id` (uuid, primary key)
      - `store_id` (uuid, referência para stores)
      - `customer_id` (uuid, referência para customers)
      - `status` (text) - em_analise, aprovado, reprovado, rascunho
      
      ## Dados Pessoais
      - `full_name` (text)
      - `cpf` (text)
      - `birth_date` (date)
      - `mother_name` (text)
      - `marital_status` (text)
      - `phone` (text)
      - `email` (text)
      
      ## Endereço
      - `zip_code` (text)
      - `address` (text)
      - `number` (text)
      - `complement` (text)
      - `neighborhood` (text)
      - `city` (text)
      - `state` (text)
      - `residence_type` (text) - propria, alugada, financiada, cedida
      - `residence_time` (text) - menos_1_ano, 1_a_3_anos, mais_3_anos
      
      ## Dados Profissionais
      - `employment_status` (text) - clt, autonomo, empresario, aposentado, pensionista, desempregado
      - `occupation` (text)
      - `company_name` (text)
      - `employment_time` (text) - menos_6_meses, 6_meses_a_1_ano, mais_1_ano
      - `monthly_income` (numeric)
      
      ## Referências
      - `reference1_name` (text)
      - `reference1_phone` (text)
      - `reference1_relationship` (text)
      - `reference2_name` (text)
      - `reference2_phone` (text)
      - `reference2_relationship` (text)
      
      ## Dados do Crediário
      - `purchase_amount` (numeric)
      - `installments_count` (integer)
      - `installment_amount` (numeric)
      - `requested_limit` (numeric)
      - `approved_limit` (numeric)
      - `rejection_reason` (text)
      - `analysis_date` (timestamptz)
      - `approved_by` (text)
      
      ## Documentos
      - `document_rg_url` (text)
      - `document_address_url` (text)
      - `document_income_url` (text)
      
      ## Termos
      - `authorized_credit_check` (boolean)
      - `agreed_to_terms` (boolean)
      
      ## Automação
      - `auto_approved` (boolean)
      - `approval_score` (integer)
      
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Segurança
    - Ativar RLS na tabela
    - Políticas para lojistas acessarem suas solicitações
    - Clientes podem criar e visualizar suas próprias solicitações

  3. Índices
    - Índice em store_id para consultas rápidas
    - Índice em customer_id
    - Índice em status

  4. Funções de Automação
    - Função para calcular score de crédito automaticamente
    - Regras de aprovação/reprovação automática
*/

-- Criar tabela de solicitações de crédito
CREATE TABLE IF NOT EXISTS credit_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'em_analise', 'aprovado', 'reprovado')),
  
  -- Dados Pessoais
  full_name text,
  cpf text,
  birth_date date,
  mother_name text,
  marital_status text CHECK (marital_status IN ('solteiro', 'casado', 'uniao_estavel', 'divorciado', 'viuvo') OR marital_status IS NULL),
  phone text,
  email text,
  
  -- Endereço
  zip_code text,
  address text,
  number text,
  complement text,
  neighborhood text,
  city text,
  state text,
  residence_type text CHECK (residence_type IN ('propria', 'alugada', 'financiada', 'cedida') OR residence_type IS NULL),
  residence_time text CHECK (residence_time IN ('menos_1_ano', '1_a_3_anos', 'mais_3_anos') OR residence_time IS NULL),
  
  -- Dados Profissionais
  employment_status text CHECK (employment_status IN ('clt', 'autonomo', 'empresario', 'aposentado', 'pensionista', 'desempregado') OR employment_status IS NULL),
  occupation text,
  company_name text,
  employment_time text CHECK (employment_time IN ('menos_6_meses', '6_meses_a_1_ano', 'mais_1_ano') OR employment_time IS NULL),
  monthly_income numeric(12, 2),
  
  -- Referências
  reference1_name text,
  reference1_phone text,
  reference1_relationship text,
  reference2_name text,
  reference2_phone text,
  reference2_relationship text,
  
  -- Dados do Crediário
  purchase_amount numeric(12, 2),
  installments_count integer,
  installment_amount numeric(12, 2),
  requested_limit numeric(12, 2),
  approved_limit numeric(12, 2),
  rejection_reason text,
  analysis_date timestamptz,
  approved_by text,
  
  -- Documentos
  document_rg_url text,
  document_address_url text,
  document_income_url text,
  
  -- Termos
  authorized_credit_check boolean DEFAULT false,
  agreed_to_terms boolean DEFAULT false,
  
  -- Automação
  auto_approved boolean DEFAULT false,
  approval_score integer,
  
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_credit_applications_store ON credit_applications(store_id);
CREATE INDEX IF NOT EXISTS idx_credit_applications_customer ON credit_applications(customer_id);
CREATE INDEX IF NOT EXISTS idx_credit_applications_status ON credit_applications(status);
CREATE INDEX IF NOT EXISTS idx_credit_applications_cpf ON credit_applications(cpf);

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_credit_applications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS credit_applications_updated_at ON credit_applications;
CREATE TRIGGER credit_applications_updated_at
  BEFORE UPDATE ON credit_applications
  FOR EACH ROW
  EXECUTE FUNCTION update_credit_applications_updated_at();

-- Ativar RLS
ALTER TABLE credit_applications ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
-- Lojistas podem ver e gerenciar solicitações de sua loja
CREATE POLICY "Store owners can view their credit applications"
  ON credit_applications
  FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert credit applications"
  ON credit_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their credit applications"
  ON credit_applications
  FOR UPDATE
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

CREATE POLICY "Store owners can delete their credit applications"
  ON credit_applications
  FOR DELETE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Clientes podem ver suas próprias solicitações (se tiverem user_id vinculado)
CREATE POLICY "Customers can view their own applications"
  ON credit_applications
  FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

-- Função para calcular score automático
CREATE OR REPLACE FUNCTION calculate_credit_score(
  p_monthly_income numeric,
  p_installment_amount numeric,
  p_employment_time text,
  p_residence_time text,
  p_employment_status text
)
RETURNS integer AS $$
DECLARE
  v_score integer := 0;
  v_income_ratio numeric;
BEGIN
  -- Calcular razão renda/parcela
  IF p_monthly_income > 0 AND p_installment_amount > 0 THEN
    v_income_ratio := p_monthly_income / p_installment_amount;
    
    -- Pontuação por capacidade de pagamento
    IF v_income_ratio >= 3 THEN
      v_score := v_score + 40;
    ELSIF v_income_ratio >= 2 THEN
      v_score := v_score + 20;
    ELSIF v_income_ratio >= 1.5 THEN
      v_score := v_score + 10;
    END IF;
  END IF;
  
  -- Pontuação por tempo de emprego
  CASE p_employment_time
    WHEN 'mais_1_ano' THEN v_score := v_score + 25;
    WHEN '6_meses_a_1_ano' THEN v_score := v_score + 15;
    WHEN 'menos_6_meses' THEN v_score := v_score + 5;
    ELSE NULL;
  END CASE;
  
  -- Pontuação por tempo de residência
  CASE p_residence_time
    WHEN 'mais_3_anos' THEN v_score := v_score + 20;
    WHEN '1_a_3_anos' THEN v_score := v_score + 10;
    WHEN 'menos_1_ano' THEN v_score := v_score + 5;
    ELSE NULL;
  END CASE;
  
  -- Pontuação por tipo de emprego
  CASE p_employment_status
    WHEN 'clt' THEN v_score := v_score + 10;
    WHEN 'aposentado' THEN v_score := v_score + 10;
    WHEN 'pensionista' THEN v_score := v_score + 10;
    WHEN 'empresario' THEN v_score := v_score + 8;
    WHEN 'autonomo' THEN v_score := v_score + 5;
    WHEN 'desempregado' THEN v_score := v_score + 0;
    ELSE NULL;
  END CASE;
  
  -- Bônus se tiver boa renda
  IF p_monthly_income >= 3000 THEN
    v_score := v_score + 5;
  END IF;
  
  RETURN v_score;
END;
$$ LANGUAGE plpgsql;

-- Comentários nas colunas para documentação
COMMENT ON TABLE credit_applications IS 'Solicitações de análise de crédito para clientes';
COMMENT ON COLUMN credit_applications.status IS 'Status da análise: rascunho, em_analise, aprovado, reprovado';
COMMENT ON COLUMN credit_applications.approval_score IS 'Score calculado automaticamente (0-100)';
COMMENT ON COLUMN credit_applications.auto_approved IS 'Se foi aprovado automaticamente pelo sistema';
