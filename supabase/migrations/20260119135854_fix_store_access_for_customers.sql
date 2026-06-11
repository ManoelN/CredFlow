/*
  # Corrigir acesso à loja para clientes do portal

  1. Alterações
    - Adiciona política para permitir que clientes vejam dados da loja
    - Clientes podem ver dados da loja se tiverem um registro de cliente vinculado

  2. Segurança
    - Mantém RLS ativado
    - Clientes só podem ver dados da loja à qual pertencem
    - Não afeta políticas existentes para donos de loja
*/

-- Remover política antiga se existir
DROP POLICY IF EXISTS "Customers can view their store" ON stores;

-- Política para clientes verem dados da loja
CREATE POLICY "Customers can view their store"
  ON stores FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM customers
      WHERE customers.store_id = stores.id
      AND customers.user_id = auth.uid()
    )
  );
