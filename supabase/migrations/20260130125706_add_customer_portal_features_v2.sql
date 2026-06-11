/*
  # Adiciona Funcionalidades do Portal do Cliente

  1. Novas Tabelas
    - `debt_negotiations` - Negociações de dívidas iniciadas pelos clientes
    - `messages` - Sistema de chat entre cliente e loja

  2. Security
    - Enable RLS on both tables
    - Customers can only view/create their own negotiations and messages
    - Store owners can view/update negotiations and messages for their store
*/

-- Create debt_negotiations table
CREATE TABLE IF NOT EXISTS debt_negotiations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  total_debt_amount decimal(10,2) NOT NULL,
  proposed_amount decimal(10,2) NOT NULL,
  proposed_installments integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  customer_notes text,
  store_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  responded_at timestamptz
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES stores(id) ON DELETE CASCADE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE NOT NULL,
  sender_type text NOT NULL CHECK (sender_type IN ('customer', 'store')),
  message text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_debt_negotiations_store_id ON debt_negotiations(store_id);
CREATE INDEX IF NOT EXISTS idx_debt_negotiations_customer_id ON debt_negotiations(customer_id);
CREATE INDEX IF NOT EXISTS idx_debt_negotiations_status ON debt_negotiations(status);
CREATE INDEX IF NOT EXISTS idx_messages_store_id ON messages(store_id);
CREATE INDEX IF NOT EXISTS idx_messages_customer_id ON messages(customer_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_read ON messages(read);

-- Enable RLS
ALTER TABLE debt_negotiations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for debt_negotiations
DROP POLICY IF EXISTS "Customers can view own negotiations" ON debt_negotiations;
CREATE POLICY "Customers can view own negotiations"
  ON debt_negotiations FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers can create negotiations" ON debt_negotiations;
CREATE POLICY "Customers can create negotiations"
  ON debt_negotiations FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers can update own pending negotiations" ON debt_negotiations;
CREATE POLICY "Customers can update own pending negotiations"
  ON debt_negotiations FOR UPDATE
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
    AND status = 'pending'
  )
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "Store owners can view store negotiations" ON debt_negotiations;
CREATE POLICY "Store owners can view store negotiations"
  ON debt_negotiations FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Store owners can update store negotiations" ON debt_negotiations;
CREATE POLICY "Store owners can update store negotiations"
  ON debt_negotiations FOR UPDATE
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

-- RLS Policies for messages
DROP POLICY IF EXISTS "Customers can view own messages" ON messages;
CREATE POLICY "Customers can view own messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Customers can create messages" ON messages;
CREATE POLICY "Customers can create messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
    AND sender_type = 'customer'
  );

DROP POLICY IF EXISTS "Customers can update own messages" ON messages;
CREATE POLICY "Customers can update own messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
    AND sender_type = 'store'
  )
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Store owners can view store messages" ON messages;
CREATE POLICY "Store owners can view store messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Store owners can create store messages" ON messages;
CREATE POLICY "Store owners can create store messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
    AND sender_type = 'store'
  );

DROP POLICY IF EXISTS "Store owners can update store messages" ON messages;
CREATE POLICY "Store owners can update store messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
    AND sender_type = 'customer'
  )
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Trigger to update updated_at on debt_negotiations
CREATE OR REPLACE FUNCTION update_debt_negotiations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_debt_negotiations_updated_at ON debt_negotiations;
CREATE TRIGGER update_debt_negotiations_updated_at
  BEFORE UPDATE ON debt_negotiations
  FOR EACH ROW
  EXECUTE FUNCTION update_debt_negotiations_updated_at();