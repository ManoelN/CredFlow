/*
  # Add Payment Information to Debt Negotiations

  ## Changes
  This migration adds fields to track payment information and expiration time for accepted negotiations:
  
  1. New Columns
    - `expires_at` (timestamptz) - Expiration date/time for the accepted offer (24h after acceptance)
    - `available_payment_methods` (jsonb) - Available payment methods (PIX, card, boleto, etc.)
  
  2. Purpose
    - Track when an accepted negotiation expires (24h window)
    - Store payment methods available for the negotiation
    - Show payment options to customers after acceptance
  
  3. Notes
    - expires_at is set when status becomes 'accepted'
    - available_payment_methods stores methods like PIX, credit card, boleto
*/

-- Add new columns to debt_negotiations table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'debt_negotiations' AND column_name = 'expires_at'
  ) THEN
    ALTER TABLE debt_negotiations ADD COLUMN expires_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'debt_negotiations' AND column_name = 'available_payment_methods'
  ) THEN
    ALTER TABLE debt_negotiations ADD COLUMN available_payment_methods jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Create index for expiration queries
CREATE INDEX IF NOT EXISTS idx_debt_negotiations_expires_at ON debt_negotiations(expires_at) WHERE expires_at IS NOT NULL;