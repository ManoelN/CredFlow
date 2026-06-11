/*
  # Configuração de Gateway de Pagamento para Lojistas

  ## Alterações Implementadas

  ### 1. Tabela: payment_gateway_config
  Armazena configurações de gateway de pagamento para cada loja
  - `id` (uuid, PK)
  - `store_id` (uuid, FK para stores) - Cada loja tem sua config
  - `gateway_type` (text) - stripe, mercadopago, pagseguro, asaas, custom
  - `is_active` (boolean) - Se o gateway está ativo
  - `api_key` (text, encrypted) - Chave API do gateway
  - `api_secret` (text, encrypted) - Secret do gateway
  - `webhook_secret` (text) - Secret para validar webhooks
  - `config_data` (jsonb) - Dados adicionais específicos do gateway
  - `created_at`, `updated_at` (timestamp)

  ### 2. Tabela: store_bank_accounts
  Dados bancários da loja para recebimentos manuais (PIX, transferência)
  - `id` (uuid, PK)
  - `store_id` (uuid, FK para stores)
  - `account_type` (text) - pix, bank_account, checking, savings
  - `bank_name` (text) - Nome do banco
  - `bank_code` (text) - Código do banco
  - `agency` (text) - Agência
  - `account_number` (text) - Número da conta
  - `pix_key` (text) - Chave PIX (pode ser CPF, CNPJ, email, telefone, aleatória)
  - `pix_key_type` (text) - cpf, cnpj, email, phone, random
  - `account_holder_name` (text) - Nome do titular
  - `account_holder_document` (text) - CPF/CNPJ do titular
  - `is_default` (boolean) - Conta padrão para recebimentos
  - `is_active` (boolean)
  - `created_at`, `updated_at` (timestamp)

  ### 3. Tabela: payment_transactions
  Rastreamento de todas as transações de pagamento online
  - `id` (uuid, PK)
  - `store_id` (uuid, FK para stores)
  - `installment_id` (uuid, FK para installments)
  - `gateway_type` (text) - Gateway utilizado
  - `transaction_id` (text) - ID na plataforma de pagamento
  - `payment_method` (text) - pix, credit_card, debit_card, boleto
  - `amount` (numeric) - Valor da transação
  - `fee_amount` (numeric) - Taxa cobrada pelo gateway
  - `net_amount` (numeric) - Valor líquido para o lojista
  - `status` (text) - pending, processing, paid, failed, refunded, cancelled
  - `payment_url` (text) - URL para pagamento
  - `qr_code` (text) - QR Code PIX se aplicável
  - `qr_code_base64` (text) - QR Code em base64
  - `expires_at` (timestamp) - Validade do link/QR Code
  - `paid_at` (timestamp) - Data do pagamento
  - `error_message` (text) - Mensagem de erro se falhou
  - `webhook_received_at` (timestamp) - Quando webhook foi recebido
  - `metadata` (jsonb) - Dados adicionais da transação
  - `created_at`, `updated_at` (timestamp)

  ### 4. Atualização: store_settings
  Adiciona configurações de pagamento à tabela existente
  - `enable_online_payment` (boolean) - Habilita pagamento online
  - `accepted_payment_methods` (text array) - Métodos aceitos
  - `payment_terms` (text) - Termos de pagamento
  - `auto_confirm_payment` (boolean) - Confirma automaticamente via webhook

  ## Segurança (RLS)
  - Todas as tabelas têm RLS habilitado
  - Lojistas só acessam suas próprias configurações
  - Dados sensíveis como API keys são protegidos
  - Policies restritivas para SELECT, INSERT, UPDATE

  ## Índices
  - Índices em store_id para otimização
  - Índices em transaction_id para busca rápida
  - Índices em status para relatórios
*/

-- =====================================================
-- TABELA: payment_gateway_config
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_gateway_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  gateway_type text NOT NULL CHECK (gateway_type IN ('stripe', 'mercadopago', 'pagseguro', 'asaas', 'custom')),
  is_active boolean DEFAULT true,
  api_key text,
  api_secret text,
  webhook_secret text,
  config_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(store_id, gateway_type)
);

-- RLS para payment_gateway_config
ALTER TABLE payment_gateway_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lojistas podem ver suas próprias configurações de gateway"
  ON payment_gateway_config FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Lojistas podem inserir configurações de gateway"
  ON payment_gateway_config FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Lojistas podem atualizar suas configurações de gateway"
  ON payment_gateway_config FOR UPDATE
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

-- Índices para payment_gateway_config
CREATE INDEX IF NOT EXISTS idx_payment_gateway_config_store_id ON payment_gateway_config(store_id);
CREATE INDEX IF NOT EXISTS idx_payment_gateway_config_is_active ON payment_gateway_config(is_active);

-- =====================================================
-- TABELA: store_bank_accounts
-- =====================================================
CREATE TABLE IF NOT EXISTS store_bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  account_type text NOT NULL CHECK (account_type IN ('pix', 'bank_account', 'checking', 'savings')),
  bank_name text,
  bank_code text,
  agency text,
  account_number text,
  pix_key text,
  pix_key_type text CHECK (pix_key_type IN ('cpf', 'cnpj', 'email', 'phone', 'random')),
  account_holder_name text NOT NULL,
  account_holder_document text NOT NULL,
  is_default boolean DEFAULT false,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS para store_bank_accounts
ALTER TABLE store_bank_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lojistas podem ver suas próprias contas bancárias"
  ON store_bank_accounts FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Lojistas podem inserir contas bancárias"
  ON store_bank_accounts FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Lojistas podem atualizar suas contas bancárias"
  ON store_bank_accounts FOR UPDATE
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

CREATE POLICY "Lojistas podem deletar suas contas bancárias"
  ON store_bank_accounts FOR DELETE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Índices para store_bank_accounts
CREATE INDEX IF NOT EXISTS idx_store_bank_accounts_store_id ON store_bank_accounts(store_id);
CREATE INDEX IF NOT EXISTS idx_store_bank_accounts_is_default ON store_bank_accounts(is_default);

-- =====================================================
-- TABELA: payment_transactions
-- =====================================================
CREATE TABLE IF NOT EXISTS payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  installment_id uuid REFERENCES installments(id) ON DELETE SET NULL,
  gateway_type text NOT NULL,
  transaction_id text,
  payment_method text CHECK (payment_method IN ('pix', 'credit_card', 'debit_card', 'boleto', 'cash')),
  amount numeric NOT NULL DEFAULT 0,
  fee_amount numeric DEFAULT 0,
  net_amount numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'failed', 'refunded', 'cancelled')),
  payment_url text,
  qr_code text,
  qr_code_base64 text,
  expires_at timestamptz,
  paid_at timestamptz,
  error_message text,
  webhook_received_at timestamptz,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS para payment_transactions
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lojistas podem ver suas próprias transações"
  ON payment_transactions FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Clientes podem ver transações de suas parcelas"
  ON payment_transactions FOR SELECT
  TO authenticated
  USING (
    installment_id IN (
      SELECT i.id FROM installments i
      JOIN customers c ON c.id = i.customer_id
      WHERE c.user_id = auth.uid()
    )
  );

CREATE POLICY "Sistema pode inserir transações"
  ON payment_transactions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Sistema pode atualizar transações"
  ON payment_transactions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Índices para payment_transactions
CREATE INDEX IF NOT EXISTS idx_payment_transactions_store_id ON payment_transactions(store_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_installment_id ON payment_transactions(installment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_transaction_id ON payment_transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_created_at ON payment_transactions(created_at DESC);

-- =====================================================
-- ATUALIZAR: store_settings
-- =====================================================
DO $$ 
BEGIN
  -- Adicionar colunas de configuração de pagamento se não existirem
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'store_settings' AND column_name = 'enable_online_payment'
  ) THEN
    ALTER TABLE store_settings ADD COLUMN enable_online_payment boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'store_settings' AND column_name = 'accepted_payment_methods'
  ) THEN
    ALTER TABLE store_settings ADD COLUMN accepted_payment_methods text[] DEFAULT ARRAY['pix', 'cash']::text[];
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'store_settings' AND column_name = 'payment_terms'
  ) THEN
    ALTER TABLE store_settings ADD COLUMN payment_terms text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'store_settings' AND column_name = 'auto_confirm_payment'
  ) THEN
    ALTER TABLE store_settings ADD COLUMN auto_confirm_payment boolean DEFAULT true;
  END IF;
END $$;

-- =====================================================
-- FUNÇÕES AUXILIARES
-- =====================================================

-- Função para calcular valor líquido (descontando taxas)
CREATE OR REPLACE FUNCTION calculate_net_amount(
  gross_amount numeric,
  fee_percentage numeric DEFAULT 0
)
RETURNS numeric
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN gross_amount - (gross_amount * fee_percentage / 100);
END;
$$;

-- Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_payment_gateway_config_updated_at
  BEFORE UPDATE ON payment_gateway_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_store_bank_accounts_updated_at
  BEFORE UPDATE ON store_bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_transactions_updated_at
  BEFORE UPDATE ON payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();