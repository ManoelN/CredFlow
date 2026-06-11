/*
  # Adiciona Funcionalidades do Portal do Cliente

  1. Novas Tabelas
    - `debt_negotiations` - Negociações de dívidas iniciadas pelos clientes
      - `id` (uuid, primary key)
      - `store_id` (uuid, foreign key)
      - `customer_id` (uuid, foreign key)
      - `total_debt_amount` (decimal) - Valor total da dívida
      - `proposed_amount` (decimal) - Valor proposto pelo cliente
      - `proposed_installments` (integer) - Número de parcelas propostas
      - `status` (text) - pending, accepted, rejected, cancelled
      - `customer_notes` (text) - Justificativa do cliente
      - `store_notes` (text) - Resposta da loja
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `responded_at` (timestamptz) - Data da resposta da loja
    
    - `messages` - Sistema de chat entre cliente e loja
      - `id` (uuid, primary key)
      - `store_id` (uuid, foreign key)
      - `customer_id` (uuid, foreign key)
      - `sender_type` (text) - customer, store
      - `message` (text)
      - `read` (boolean)
      - `created_at` (timestamptz)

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

-- Customers can view their own negotiations
CREATE POLICY "Customers can view own negotiations"
  ON debt_negotiations FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

-- Customers can create negotiations
CREATE POLICY "Customers can create negotiations"
  ON debt_negotiations FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

-- Customers can update their own pending negotiations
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

-- Store owners can view negotiations for their store
CREATE POLICY "Store owners can view store negotiations"
  ON debt_negotiations FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Store owners can update negotiations for their store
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

-- Customers can view their own messages
CREATE POLICY "Customers can view own messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
  );

-- Customers can create messages
CREATE POLICY "Customers can create messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    customer_id IN (
      SELECT id FROM customers WHERE user_id = auth.uid()
    )
    AND sender_type = 'customer'
  );

-- Customers can mark their received messages as read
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

-- Store owners can view messages for their store
CREATE POLICY "Store owners can view store messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
  );

-- Store owners can create messages for their store
CREATE POLICY "Store owners can create store messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    store_id IN (
      SELECT id FROM stores WHERE owner_id = auth.uid()
    )
    AND sender_type = 'store'
  );

-- Store owners can mark customer messages as read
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

CREATE TRIGGER update_debt_negotiations_updated_at
  BEFORE UPDATE ON debt_negotiations
  FOR EACH ROW
  EXECUTE FUNCTION update_debt_negotiations_updated_at();
