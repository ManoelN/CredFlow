/*
  # Sistema Completo - Funcionalidades Avançadas

  ## 1. Nova Tabela: store_settings
  Configurações por loja:
    - `id` (uuid, primary key)
    - `store_id` (uuid, foreign key para stores)
    - `interest_rate` (decimal) - Taxa de juros por dia de atraso
    - `late_fee` (decimal) - Multa fixa por atraso
    - `late_fee_percentage` (decimal) - Multa em porcentagem
    - `days_before_reminder` (integer) - Dias antes do vencimento para lembrete
    - `days_after_overdue` (integer) - Dias após vencimento para lembrete
    - `enable_whatsapp_notifications` (boolean)
    - `enable_email_notifications` (boolean)
    - `enable_auto_late_fees` (boolean)
    - `max_installments` (integer) - Número máximo de parcelas
    - `min_installment_value` (decimal) - Valor mínimo da parcela

  ## 2. Nova Tabela: payment_methods
  Registro de formas de pagamento

  ## 3. Nova Tabela: payment_receipts
  Recibos de pagamento

  ## 4. Nova Tabela: debt_renegotiations
  Renegociações de dívidas

  ## 5. Nova Tabela: customer_credit_score
  Score de crédito dos clientes

  ## 6. Nova Tabela: scheduled_notifications
  Notificações programadas

  ## 7. Alterações em installments
  Novos campos para multas, juros e descontos

  ## 8. Security
  RLS habilitado em todas as tabelas
*/

-- 1. Tabela de configurações da loja
CREATE TABLE IF NOT EXISTS store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  interest_rate decimal(5,2) DEFAULT 0.033,
  late_fee decimal(10,2) DEFAULT 0,
  late_fee_percentage decimal(5,2) DEFAULT 2.0,
  days_before_reminder integer DEFAULT 3,
  days_after_overdue integer DEFAULT 1,
  enable_whatsapp_notifications boolean DEFAULT true,
  enable_email_notifications boolean DEFAULT true,
  enable_auto_late_fees boolean DEFAULT true,
  max_installments integer DEFAULT 12,
  min_installment_value decimal(10,2) DEFAULT 10.00,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(store_id)
);

ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own store settings"
  ON store_settings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = store_settings.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own store settings"
  ON store_settings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = store_settings.store_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = store_settings.store_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own store settings"
  ON store_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = store_settings.store_id
      AND stores.owner_id = auth.uid()
    )
  );

-- 2. Tabela de formas de pagamento
CREATE TABLE IF NOT EXISTS payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installment_id uuid NOT NULL REFERENCES installments(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('dinheiro', 'pix', 'debito', 'credito', 'boleto', 'outro')),
  amount decimal(10,2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view payment methods"
  ON payment_methods FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM installments
      JOIN sales ON sales.id = installments.sale_id
      JOIN stores ON stores.id = sales.store_id
      WHERE installments.id = payment_methods.installment_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert payment methods"
  ON payment_methods FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM installments
      JOIN sales ON sales.id = installments.sale_id
      JOIN stores ON stores.id = sales.store_id
      WHERE installments.id = payment_methods.installment_id
      AND stores.owner_id = auth.uid()
    )
  );

-- 3. Tabela de recibos
CREATE TABLE IF NOT EXISTS payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installment_id uuid NOT NULL REFERENCES installments(id) ON DELETE CASCADE,
  receipt_number text NOT NULL,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  amount_paid decimal(10,2) NOT NULL,
  payment_method text NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(receipt_number)
);

ALTER TABLE payment_receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view payment receipts"
  ON payment_receipts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM installments
      JOIN sales ON sales.id = installments.sale_id
      JOIN stores ON stores.id = sales.store_id
      WHERE installments.id = payment_receipts.installment_id
      AND stores.owner_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM installments
      JOIN customers ON customers.id = installments.customer_id
      WHERE installments.id = payment_receipts.installment_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert payment receipts"
  ON payment_receipts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM installments
      JOIN sales ON sales.id = installments.sale_id
      JOIN stores ON stores.id = sales.store_id
      WHERE installments.id = payment_receipts.installment_id
      AND stores.owner_id = auth.uid()
    )
  );

-- 4. Tabela de renegociações
CREATE TABLE IF NOT EXISTS debt_renegotiations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  original_debt decimal(10,2) NOT NULL,
  negotiated_amount decimal(10,2) NOT NULL,
  discount_amount decimal(10,2) DEFAULT 0,
  new_installments_count integer NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  notes text,
  created_at timestamptz DEFAULT now(),
  approved_at timestamptz
);

ALTER TABLE debt_renegotiations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view renegotiations"
  ON debt_renegotiations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = debt_renegotiations.store_id
      AND stores.owner_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = debt_renegotiations.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage renegotiations"
  ON debt_renegotiations FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = debt_renegotiations.store_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores
      WHERE stores.id = debt_renegotiations.store_id
      AND stores.owner_id = auth.uid()
    )
  );

-- 5. Tabela de score de crédito
CREATE TABLE IF NOT EXISTS customer_credit_score (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  score integer DEFAULT 500 CHECK (score >= 0 AND score <= 1000),
  total_purchases integer DEFAULT 0,
  total_spent decimal(10,2) DEFAULT 0,
  on_time_payments integer DEFAULT 0,
  late_payments integer DEFAULT 0,
  current_debt decimal(10,2) DEFAULT 0,
  last_purchase_date date,
  blocked boolean DEFAULT false,
  block_reason text,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(customer_id)
);

ALTER TABLE customer_credit_score ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view credit scores"
  ON customer_credit_score FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      JOIN stores ON stores.id = customers.store_id
      WHERE customers.id = customer_credit_score.customer_id
      AND stores.owner_id = auth.uid()
    )
    OR
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.id = customer_credit_score.customer_id
      AND customers.user_id = auth.uid()
    )
  );

CREATE POLICY "Store users can manage credit scores"
  ON customer_credit_score FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      JOIN stores ON stores.id = customers.store_id
      WHERE customers.id = customer_credit_score.customer_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM customers
      JOIN stores ON stores.id = customers.store_id
      WHERE customers.id = customer_credit_score.customer_id
      AND stores.owner_id = auth.uid()
    )
  );

-- 6. Tabela de notificações programadas
CREATE TABLE IF NOT EXISTS scheduled_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  installment_id uuid REFERENCES installments(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('reminder', 'overdue', 'receipt', 'welcome')),
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms')),
  scheduled_for timestamptz NOT NULL,
  sent_at timestamptz,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'cancelled')),
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE scheduled_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view notifications"
  ON scheduled_notifications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      JOIN stores ON stores.id = customers.store_id
      WHERE customers.id = scheduled_notifications.customer_id
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can manage notifications"
  ON scheduled_notifications FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      JOIN stores ON stores.id = customers.store_id
      WHERE customers.id = scheduled_notifications.customer_id
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM customers
      JOIN stores ON stores.id = customers.store_id
      WHERE customers.id = scheduled_notifications.customer_id
      AND stores.owner_id = auth.uid()
    )
  );

-- 7. Adicionar novos campos em installments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'installments' AND column_name = 'late_fee'
  ) THEN
    ALTER TABLE installments ADD COLUMN late_fee decimal(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'installments' AND column_name = 'interest'
  ) THEN
    ALTER TABLE installments ADD COLUMN interest decimal(10,2) DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'installments' AND column_name = 'original_amount'
  ) THEN
    ALTER TABLE installments ADD COLUMN original_amount decimal(10,2);
    UPDATE installments SET original_amount = amount WHERE original_amount IS NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'installments' AND column_name = 'discount'
  ) THEN
    ALTER TABLE installments ADD COLUMN discount decimal(10,2) DEFAULT 0;
  END IF;
END $$;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_store_settings_store_id ON store_settings(store_id);
CREATE INDEX IF NOT EXISTS idx_payment_methods_installment_id ON payment_methods(installment_id);
CREATE INDEX IF NOT EXISTS idx_payment_receipts_installment_id ON payment_receipts(installment_id);
CREATE INDEX IF NOT EXISTS idx_debt_renegotiations_customer_id ON debt_renegotiations(customer_id);
CREATE INDEX IF NOT EXISTS idx_debt_renegotiations_status ON debt_renegotiations(status);
CREATE INDEX IF NOT EXISTS idx_customer_credit_score_customer_id ON customer_credit_score(customer_id);
CREATE INDEX IF NOT EXISTS idx_scheduled_notifications_scheduled_for ON scheduled_notifications(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_scheduled_notifications_status ON scheduled_notifications(status);
