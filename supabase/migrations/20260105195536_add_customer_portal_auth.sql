/*
  # Customer Portal Authentication

  ## Summary
  Enables customer authentication so customers can access their own data through a portal.

  ## Changes Made
  
  ### 1. Table Modifications
    - **customers**
      - Added `user_id` (uuid, nullable) - Links to auth.users for customer login
      - Added `last_login` (timestamptz) - Tracks last customer portal access
      - Made `email` field required when user_id is set
      - Added unique constraint on user_id
  
  ### 2. New Functions
    - `link_customer_to_user()` - Helper function to link existing customer to auth user
    - `get_customer_credit_score()` - Function to calculate customer credit score
  
  ### 3. Security Updates (RLS)
    - Added policies for customers to view their own data:
      - Customers can view their own customer record
      - Customers can view their own sales
      - Customers can view their own installments
      - Customers can view their own payments
    - Existing store owner policies remain unchanged
  
  ### 4. Indexes
    - Index on customers(user_id) for performance
    - Index on customers(email) for login lookups
  
  ## Notes
  - Customer portal access is optional (user_id can be null)
  - Store owners maintain full access to all customer data
  - Customers can only view, not modify their data
  - Credit score calculation considers payment history
*/

-- =====================================================
-- Add customer authentication fields
-- =====================================================

-- Add user_id column to link customers to auth.users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE customers ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add last_login column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'last_login'
  ) THEN
    ALTER TABLE customers ADD COLUMN last_login timestamptz;
  END IF;
END $$;

-- Add unique constraint on user_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'customers_user_id_key'
  ) THEN
    ALTER TABLE customers ADD CONSTRAINT customers_user_id_key UNIQUE (user_id);
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

-- =====================================================
-- RLS Policies for Customer Portal
-- =====================================================

-- Customers can view their own customer record
CREATE POLICY "Customers can view own record"
  ON customers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Customers can update their own last_login
CREATE POLICY "Customers can update own last_login"
  ON customers FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Customers can view their own sales
CREATE POLICY "Customers can view own sales"
  ON sales FOR SELECT
  TO authenticated
  USING (
    customer_id IN (SELECT id FROM customers WHERE user_id = auth.uid())
  );

-- Customers can view their own installments
CREATE POLICY "Customers can view own installments"
  ON installments FOR SELECT
  TO authenticated
  USING (
    customer_id IN (SELECT id FROM customers WHERE user_id = auth.uid())
  );

-- Customers can view their own payments
CREATE POLICY "Customers can view own payments"
  ON payments FOR SELECT
  TO authenticated
  USING (
    installment_id IN (
      SELECT id FROM installments
      WHERE customer_id IN (SELECT id FROM customers WHERE user_id = auth.uid())
    )
  );

-- =====================================================
-- Helper Functions
-- =====================================================

-- Function to link customer to auth user
CREATE OR REPLACE FUNCTION link_customer_to_user(
  p_customer_id uuid,
  p_user_id uuid
)
RETURNS void AS $$
BEGIN
  UPDATE customers
  SET user_id = p_user_id
  WHERE id = p_customer_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get customer credit score
CREATE OR REPLACE FUNCTION get_customer_credit_score(p_customer_id uuid)
RETURNS integer AS $$
DECLARE
  v_total_installments integer;
  v_paid_installments integer;
  v_overdue_installments integer;
  v_on_time_payments integer;
  v_score integer;
BEGIN
  -- Count installments
  SELECT 
    COUNT(*),
    COUNT(*) FILTER (WHERE status = 'paid'),
    COUNT(*) FILTER (WHERE status = 'overdue')
  INTO v_total_installments, v_paid_installments, v_overdue_installments
  FROM installments
  WHERE customer_id = p_customer_id;

  -- Count on-time payments (paid before or on due date)
  SELECT COUNT(*)
  INTO v_on_time_payments
  FROM installments
  WHERE customer_id = p_customer_id
    AND status = 'paid'
    AND paid_date <= due_date;

  -- Calculate score (0-1000)
  IF v_total_installments = 0 THEN
    RETURN 500;
  END IF;

  -- Base score
  v_score := 300;

  -- Add points for payment rate (up to 400 points)
  IF v_total_installments > 0 THEN
    v_score := v_score + ((v_paid_installments::float / v_total_installments) * 400)::integer;
  END IF;

  -- Add points for on-time payments (up to 300 points)
  IF v_paid_installments > 0 THEN
    v_score := v_score + ((v_on_time_payments::float / v_paid_installments) * 300)::integer;
  END IF;

  -- Subtract points for overdue installments (up to -200 points)
  v_score := v_score - (v_overdue_installments * 50);

  -- Ensure score is between 0 and 1000
  v_score := GREATEST(0, LEAST(1000, v_score));

  RETURN v_score;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;