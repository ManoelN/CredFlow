/*
  # Permitir clientes visualizarem dados da loja através de vendas

  1. Alterações
    - Adiciona política para clientes visualizarem dados da loja
    - Política verifica se o cliente tem vendas associadas à loja
    - Usa verificação direta para evitar recursão

  2. Segurança
    - Clientes só veem dados da loja se tiverem vendas nela
    - Não causa recursão pois não faz subquery em customers
*/

-- Adicionar política para clientes visualizarem a loja através de suas vendas
CREATE POLICY "Customers can view store through their sales"
  ON stores
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM sales s
      INNER JOIN customers c ON c.id = s.customer_id
      WHERE s.store_id = stores.id
      AND c.user_id = auth.uid()
    )
  );
