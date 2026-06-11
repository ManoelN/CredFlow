/*
  # Fix Duplicate Stores

  1. Remove duplicate stores
    - Keep only the first store for each owner
    - Preserve stores with customers
  
  2. Add unique constraint
    - Prevent future duplicate stores per owner
*/

-- First, for users with multiple stores, keep only one (prefer the one with customers or the oldest)
DO $$ 
DECLARE
  owner_record RECORD;
  keep_store_id uuid;
BEGIN
  -- For each owner that has multiple stores
  FOR owner_record IN 
    SELECT owner_id, COUNT(*) as store_count
    FROM stores
    GROUP BY owner_id
    HAVING COUNT(*) > 1
  LOOP
    -- Find the store to keep (prefer one with customers, or the oldest one)
    SELECT id INTO keep_store_id
    FROM stores s
    WHERE s.owner_id = owner_record.owner_id
    ORDER BY 
      (SELECT COUNT(*) FROM customers c WHERE c.store_id = s.id) DESC,
      s.created_at ASC
    LIMIT 1;
    
    -- Delete all other stores for this owner
    DELETE FROM stores
    WHERE owner_id = owner_record.owner_id
      AND id != keep_store_id;
    
    RAISE NOTICE 'Kept store % for owner %, deleted % duplicates', 
      keep_store_id, owner_record.owner_id, owner_record.store_count - 1;
  END LOOP;
END $$;

-- Add unique constraint to prevent future duplicates
ALTER TABLE stores 
DROP CONSTRAINT IF EXISTS stores_owner_id_unique;

ALTER TABLE stores 
ADD CONSTRAINT stores_owner_id_unique UNIQUE (owner_id);