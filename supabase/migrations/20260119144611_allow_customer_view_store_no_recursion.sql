/*
  # Permitir clientes visualizarem loja sem recursão

  1. Nova Função
    - Cria função SECURITY DEFINER para verificar acesso
    - Evita recursão pois executa com privilégios elevados
    - Verifica se cliente tem vendas na loja

  2. Nova Política
    - Permite clientes visualizarem stores através de vendas
    - Usa a função para evitar recursão infinita

  3. Segurança
    - Clientes só veem stores onde têm vendas
    - Função é segura e não expõe dados sensíveis
*/

-- Criar função para verificar se cliente pode ver a loja
CREATE OR REPLACE FUNCTION can_customer_view_store(p_store_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  -- Verifica se o usuário atual tem vendas nesta loja
  RETURN EXISTS (
    SELECT 1
    FROM sales s
    INNER JOIN customers c ON c.id = s.customer_id
    WHERE s.store_id = p_store_id
    AND c.user_id = auth.uid()
    LIMIT 1
  );
END;
$$;

-- Adicionar política para clientes visualizarem lojas
CREATE POLICY "Customers can view store if have sales"
  ON stores
  FOR SELECT
  TO authenticated
  USING (
    -- Proprietário ou cliente com vendas
    auth.uid() = owner_id OR can_customer_view_store(id)
  );
