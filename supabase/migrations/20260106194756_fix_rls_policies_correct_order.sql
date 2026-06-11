/*
  # Corrigir Políticas RLS - Ordem Correta

  ## Problema
  - Políticas de insert bloqueando operações válidas
  - Função get_user_store_id() causando problemas

  ## Solução
  - Dropar policies primeiro
  - Depois dropar função
  - Recriar policies com EXISTS otimizado
*/

-- =====================================================
-- DROPAR TODAS AS POLICIES PRIMEIRO
-- =====================================================

-- customers
DROP POLICY IF EXISTS "Store owners can view their customers" ON customers;
DROP POLICY IF EXISTS "Store owners can insert their customers" ON customers;
DROP POLICY IF EXISTS "Store owners can update their customers" ON customers;
DROP POLICY IF EXISTS "Store owners can delete their customers" ON customers;

-- sales
DROP POLICY IF EXISTS "Store owners can view their sales" ON sales;
DROP POLICY IF EXISTS "Store owners can insert their sales" ON sales;
DROP POLICY IF EXISTS "Store owners can update their sales" ON sales;
DROP POLICY IF EXISTS "Store owners can delete their sales" ON sales;

-- installments
DROP POLICY IF EXISTS "Store owners can view their installments" ON installments;
DROP POLICY IF EXISTS "Store owners can insert their installments" ON installments;
DROP POLICY IF EXISTS "Store owners can update their installments" ON installments;
DROP POLICY IF EXISTS "Store owners can delete their installments" ON installments;

-- payments
DROP POLICY IF EXISTS "Store owners can view their payments" ON payments;
DROP POLICY IF EXISTS "Store owners can insert their payments" ON payments;
DROP POLICY IF EXISTS "Store owners can update their payments" ON payments;
DROP POLICY IF EXISTS "Store owners can delete their payments" ON payments;

-- expenses
DROP POLICY IF EXISTS "Store owners can view their expenses" ON expenses;
DROP POLICY IF EXISTS "Store owners can insert their expenses" ON expenses;
DROP POLICY IF EXISTS "Store owners can update their expenses" ON expenses;
DROP POLICY IF EXISTS "Store owners can delete their expenses" ON expenses;

-- Agora podemos dropar a função
DROP FUNCTION IF EXISTS get_user_store_id();

-- =====================================================
-- RECRIAR POLICIES: customers
-- =====================================================

CREATE POLICY "Store owners can view their customers"
  ON customers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = customers.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their customers"
  ON customers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = customers.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their customers"
  ON customers FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = customers.store_id 
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = customers.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can delete their customers"
  ON customers FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = customers.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

-- =====================================================
-- RECRIAR POLICIES: sales
-- =====================================================

CREATE POLICY "Store owners can view their sales"
  ON sales FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = sales.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their sales"
  ON sales FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = sales.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their sales"
  ON sales FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = sales.store_id 
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = sales.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can delete their sales"
  ON sales FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = sales.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

-- =====================================================
-- RECRIAR POLICIES: installments
-- =====================================================

CREATE POLICY "Store owners can view their installments"
  ON installments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = installments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their installments"
  ON installments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = installments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their installments"
  ON installments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = installments.store_id 
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = installments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can delete their installments"
  ON installments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = installments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

-- =====================================================
-- RECRIAR POLICIES: payments
-- =====================================================

CREATE POLICY "Store owners can view their payments"
  ON payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = payments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = payments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = payments.store_id 
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = payments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can delete their payments"
  ON payments FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = payments.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

-- =====================================================
-- RECRIAR POLICIES: expenses
-- =====================================================

CREATE POLICY "Store owners can view their expenses"
  ON expenses FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = expenses.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can insert their expenses"
  ON expenses FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = expenses.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can update their expenses"
  ON expenses FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = expenses.store_id 
      AND stores.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = expenses.store_id 
      AND stores.owner_id = auth.uid()
    )
  );

CREATE POLICY "Store owners can delete their expenses"
  ON expenses FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM stores 
      WHERE stores.id = expenses.store_id 
      AND stores.owner_id = auth.uid()
    )
  );
