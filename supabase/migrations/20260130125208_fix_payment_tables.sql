/*
  # Fix Payment Tables

  1. Tabelas
    - `payment_gateway_config` - Configurações de gateway de pagamento
    - `store_bank_accounts` - Contas bancárias e PIX das lojas
    - `payment_transactions` - Transações de pagamento online
  
  2. Segurança
    - RLS habilitado em todas as tabelas
    - Políticas para lojistas acessarem apenas seus dados
    - Políticas para clientes verem transações de suas parcelas
*/

-- TABELA: payment_gateway_config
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

ALTER TABLE payment_gateway_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lojistas podem ver suas próprias configurações de gateway" ON payment_gateway_config;
CREATE POLICY "Lojistas podem ver suas próprias configurações de gateway"
  ON payment_gateway_config FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Lojistas podem inserir configurações de gateway" ON payment_gateway_config;
CREATE POLICY "Lojistas podem inserir configurações de gateway"
  ON payment_gateway_config FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Lojistas podem atualizar suas configurações de gateway" ON payment_gateway_config;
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

DROP POLICY IF EXISTS "Lojistas podem deletar configurações de gateway" ON payment_gateway_config;
CREATE POLICY "Lojistas podem deletar configurações de gateway"
  ON payment_gateway_config FOR DELETE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_payment_gateway_config_store_id ON payment_gateway_config(store_id);
CREATE INDEX IF NOT EXISTS idx_payment_gateway_config_is_active ON payment_gateway_config(is_active);

-- TABELA: store_bank_accounts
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

ALTER TABLE store_bank_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lojistas podem ver suas próprias contas bancárias" ON store_bank_accounts;
CREATE POLICY "Lojistas podem ver suas próprias contas bancárias"
  ON store_bank_accounts FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Lojistas podem inserir contas bancárias" ON store_bank_accounts;
CREATE POLICY "Lojistas podem inserir contas bancárias"
  ON store_bank_accounts FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Lojistas podem atualizar suas contas bancárias" ON store_bank_accounts;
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

DROP POLICY IF EXISTS "Lojistas podem deletar suas contas bancárias" ON store_bank_accounts;
CREATE POLICY "Lojistas podem deletar suas contas bancárias"
  ON store_bank_accounts FOR DELETE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_store_bank_accounts_store_id ON store_bank_accounts(store_id);
CREATE INDEX IF NOT EXISTS idx_store_bank_accounts_is_default ON store_bank_accounts(is_default);

-- TABELA: payment_transactions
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

ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lojistas podem ver suas próprias transações" ON payment_transactions;
CREATE POLICY "Lojistas podem ver suas próprias transações"
  ON payment_transactions FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Clientes podem ver transações de suas parcelas" ON payment_transactions;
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

DROP POLICY IF EXISTS "Sistema pode inserir transações" ON payment_transactions;
CREATE POLICY "Sistema pode inserir transações"
  ON payment_transactions FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Sistema pode atualizar transações" ON payment_transactions;
CREATE POLICY "Sistema pode atualizar transações"
  ON payment_transactions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_store_id ON payment_transactions(store_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_installment_id ON payment_transactions(installment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_transaction_id ON payment_transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_created_at ON payment_transactions(created_at DESC);