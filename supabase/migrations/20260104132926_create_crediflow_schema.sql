/*
  # CrediFlow - Sistema SaaS de Crediário e Cobrança Digital
  
  ## Visão Geral
  Sistema multi-tenant para gestão de crediário, cobrança e controle financeiro.
  Cada lojista possui sua própria loja com isolamento completo de dados.

  ## Tabelas Criadas
  
  ### 1. stores (Lojas)
  - `id` (uuid, primary key)
  - `owner_id` (uuid, referência ao auth.users)
  - `name` (text, nome da loja)
  - `cnpj` (text, opcional)
  - `phone` (text)
  - `address` (text, opcional)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)
  
  ### 2. customers (Clientes)
  - `id` (uuid, primary key)
  - `store_id` (uuid, FK para stores)
  - `name` (text, nome do cliente)
  - `cpf_cnpj` (text)
  - `phone` (text, WhatsApp)
  - `email` (text, opcional)
  - `address` (text)
  - `city` (text)
  - `state` (text)
  - `zip_code` (text)
  - `status` (text, 'active'|'inactive'|'blocked')
  - `notes` (text, observações)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)
  
  ### 3. sales (Vendas)
  - `id` (uuid, primary key)
  - `store_id` (uuid, FK para stores)
  - `customer_id` (uuid, FK para customers)
  - `total_amount` (decimal, valor total)
  - `installments_count` (integer, quantidade de parcelas)
  - `description` (text, descrição da venda)
  - `status` (text, 'active'|'completed'|'cancelled')
  - `created_at` (timestamp)
  - `updated_at` (timestamp)
  
  ### 4. installments (Parcelas)
  - `id` (uuid, primary key)
  - `store_id` (uuid, FK para stores)
  - `sale_id` (uuid, FK para sales)
  - `customer_id` (uuid, FK para customers)
  - `installment_number` (integer, número da parcela)
  - `amount` (decimal, valor da parcela)
  - `due_date` (date, data de vencimento)
  - `paid_date` (date, data do pagamento)
  - `status` (text, 'pending'|'paid'|'overdue'|'cancelled')
  - `payment_method` (text, 'pix'|'card'|'cash'|'link')
  - `payment_link` (text, link de pagamento gerado)
  - `notes` (text)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)
  
  ### 5. payments (Pagamentos)
  - `id` (uuid, primary key)
  - `store_id` (uuid, FK para stores)
  - `installment_id` (uuid, FK para installments)
  - `amount` (decimal)
  - `payment_date` (timestamp)
  - `payment_method` (text)
  - `transaction_id` (text, ID da transação externa)
  - `notes` (text)
  - `created_at` (timestamp)
  
  ### 6. expenses (Despesas)
  - `id` (uuid, primary key)
  - `store_id` (uuid, FK para stores)
  - `description` (text)
  - `amount` (decimal)
  - `category` (text)
  - `expense_date` (date)
  - `notes` (text)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)

  ## Segurança (RLS)
  - Todas as tabelas têm RLS habilitado
  - Usuários só acessam dados da própria loja
  - Policies para SELECT, INSERT, UPDATE e DELETE
  
  ## Índices
  - Índices para otimizar consultas por store_id
  - Índices para status e datas
*/

-- Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- TABELA: stores
-- =====================================================
CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  cnpj text,
  phone text NOT NULL,
  address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_stores_owner_id ON stores(owner_id);

-- RLS
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own store"
  ON stores FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY "Users can insert own store"
  ON stores FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can update own store"
  ON stores FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Users can delete own store"
  ON stores FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- =====================================================
-- TABELA: customers
-- =====================================================
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  cpf_cnpj text,
  phone text NOT NULL,
  email text,
  address text,
  city text,
  state text,
  zip_code text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blocked')),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_customers_store_id ON customers(store_id);
CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);

-- RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view their customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can insert their customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can update their customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  )
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can delete their customers"
  ON customers FOR DELETE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

-- =====================================================
-- TABELA: sales
-- =====================================================
CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total_amount decimal(10, 2) NOT NULL DEFAULT 0,
  installments_count integer NOT NULL DEFAULT 1,
  description text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_sales_store_id ON sales(store_id);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);

-- RLS
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view their sales"
  ON sales FOR SELECT
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can insert their sales"
  ON sales FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can update their sales"
  ON sales FOR UPDATE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  )
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can delete their sales"
  ON sales FOR DELETE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

-- =====================================================
-- TABELA: installments
-- =====================================================
CREATE TABLE IF NOT EXISTS installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  installment_number integer NOT NULL,
  amount decimal(10, 2) NOT NULL DEFAULT 0,
  due_date date NOT NULL,
  paid_date date,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
  payment_method text CHECK (payment_method IN ('pix', 'card', 'cash', 'link', 'other')),
  payment_link text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_installments_store_id ON installments(store_id);
CREATE INDEX IF NOT EXISTS idx_installments_sale_id ON installments(sale_id);
CREATE INDEX IF NOT EXISTS idx_installments_customer_id ON installments(customer_id);
CREATE INDEX IF NOT EXISTS idx_installments_status ON installments(status);
CREATE INDEX IF NOT EXISTS idx_installments_due_date ON installments(due_date);

-- RLS
ALTER TABLE installments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view their installments"
  ON installments FOR SELECT
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can insert their installments"
  ON installments FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can update their installments"
  ON installments FOR UPDATE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  )
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can delete their installments"
  ON installments FOR DELETE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

-- =====================================================
-- TABELA: payments
-- =====================================================
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  installment_id uuid NOT NULL REFERENCES installments(id) ON DELETE CASCADE,
  amount decimal(10, 2) NOT NULL DEFAULT 0,
  payment_date timestamptz DEFAULT now(),
  payment_method text NOT NULL,
  transaction_id text,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_payments_store_id ON payments(store_id);
CREATE INDEX IF NOT EXISTS idx_payments_installment_id ON payments(installment_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);

-- RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view their payments"
  ON payments FOR SELECT
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can insert their payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can update their payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  )
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can delete their payments"
  ON payments FOR DELETE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

-- =====================================================
-- TABELA: expenses
-- =====================================================
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  description text NOT NULL,
  amount decimal(10, 2) NOT NULL DEFAULT 0,
  category text,
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_expenses_store_id ON expenses(store_id);
CREATE INDEX IF NOT EXISTS idx_expenses_expense_date ON expenses(expense_date);

-- RLS
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Store owners can view their expenses"
  ON expenses FOR SELECT
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can insert their expenses"
  ON expenses FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can update their expenses"
  ON expenses FOR UPDATE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  )
  WITH CHECK (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

CREATE POLICY "Store owners can delete their expenses"
  ON expenses FOR DELETE
  TO authenticated
  USING (
    store_id IN (SELECT id FROM stores WHERE owner_id = auth.uid())
  );

-- =====================================================
-- FUNÇÕES E TRIGGERS
-- =====================================================

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_stores_updated_at') THEN
    CREATE TRIGGER update_stores_updated_at
      BEFORE UPDATE ON stores
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_customers_updated_at') THEN
    CREATE TRIGGER update_customers_updated_at
      BEFORE UPDATE ON customers
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_sales_updated_at') THEN
    CREATE TRIGGER update_sales_updated_at
      BEFORE UPDATE ON sales
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_installments_updated_at') THEN
    CREATE TRIGGER update_installments_updated_at
      BEFORE UPDATE ON installments
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_expenses_updated_at') THEN
    CREATE TRIGGER update_expenses_updated_at
      BEFORE UPDATE ON expenses
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Função para atualizar status de parcelas vencidas
CREATE OR REPLACE FUNCTION update_overdue_installments()
RETURNS void AS $$
BEGIN
  UPDATE installments
  SET status = 'overdue'
  WHERE status = 'pending'
    AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;