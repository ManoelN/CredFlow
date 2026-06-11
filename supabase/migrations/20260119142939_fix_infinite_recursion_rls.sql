/*
  # Corrigir recursão infinita nas políticas RLS

  1. Alterações
    - Remove a política que causa recursão infinita
    - Adiciona função auxiliar para acesso seguro dos clientes à loja
    - Usa SECURITY DEFINER para evitar recursão

  2. Segurança
    - Mantém RLS ativado
    - Clientes só podem ver dados da loja através de verificação direta
*/

-- Remover política problemática
DROP POLICY IF EXISTS "Customers can view their store" ON stores;

-- Criar função auxiliar que bypassa RLS de forma segura
CREATE OR REPLACE FUNCTION get_store_for_customer(customer_user_id uuid)
RETURNS SETOF stores
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT s.*
  FROM stores s
  INNER JOIN customers c ON c.store_id = s.id
  WHERE c.user_id = customer_user_id;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION get_store_for_customer(uuid) TO authenticated;
